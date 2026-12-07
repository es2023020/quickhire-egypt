// Self-contained on purpose: this project's serverless functions are ESM
// ("type": "module") and do not resolve relative imports of TypeScript files,
// so a shared module is inlined here instead of imported. The same code lives in
// src/lib/candidate-scoring.ts, which is what the app and its tests use.

// Shared candidate scoring engine.
//
// It lives outside /api on purpose. A module under api/ is treated as a function entrypoint,
// and one whose name starts with an underscore is left out of the deployed function bundle
// altogether, so importing it from api/apply.ts and api/score.ts crashed both functions at
// load time: the import resolved at build time and there was no file to load at runtime. From
// src/lib the build traces it as an ordinary dependency of the two functions.


const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "google/gemini-3.8-flash";

export interface VoiceNoteInput {
  lang?: string;
  path?: string;
  data?: string;
  is_silent?: boolean;
  is_empty?: boolean;
  detected_language?: string;
  has_arabic_words?: boolean;
  transcript?: string;
  audio_level?: number;
  duration_seconds?: number;
}

export interface ScoreEvaluationOutput {
  english_score: number;
  comm_score: number;
  exp_score: number;
  total_score: number;
  ai_reason: string;
  ai_notes: string;
  transcripts?: Record<string, string>;
  scoring_status: "done" | "fallback";
  scoring_model: string;
}

function extractBase64Audio(dataUrl?: string): { data: string; format: string } | null {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:audio\/([a-zA-Z0-9.+-]+)(?:;[^,]*)?;base64,(.+)$/);
  if (match) {
    let fmt = match[1].toLowerCase();
    if (fmt === "mpeg") fmt = "mp3";
    if (fmt === "x-m4a" || fmt === "mp4") fmt = "m4a";
    if (fmt.includes("webm")) fmt = "webm";
    if (fmt.includes("ogg")) fmt = "ogg";
    if (fmt.includes("wav")) fmt = "wav";
    return { data: match[2], format: fmt };
  }
  const videoWebm = dataUrl.match(/^data:video\/webm(?:;[^,]*)?;base64,(.+)$/);
  if (videoWebm) {
    return { data: videoWebm[1], format: "webm" };
  }
  return null;
}

async function fetchAudioAsBase64(url: string): Promise<{ data: string; format: string } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "audio/webm";
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 8 * 1024 * 1024) return null;
    const base64 = Buffer.from(arrayBuf).toString("base64");
    let format = "webm";
    if (contentType.includes("mp3") || contentType.includes("mpeg") || url.endsWith(".mp3")) format = "mp3";
    else if (contentType.includes("wav") || url.endsWith(".wav")) format = "wav";
    else if (contentType.includes("ogg") || url.endsWith(".ogg")) format = "ogg";
    else if (contentType.includes("mp4") || contentType.includes("m4a") || url.endsWith(".m4a")) format = "m4a";
    return { data: base64, format };
  } catch {
    return null;
  }
}

export function deterministicFallbackScore(applicant: any, offer: any): ScoreEvaluationOutput {
  const voiceNotes: VoiceNoteInput[] = applicant?.voice_notes || [];
  let hasSilentNote = false;
  let hasArabicInEnglishRole = false;

  for (const v of voiceNotes) {
    const isEn = (v.lang || "en").toLowerCase().includes("en");
    const isSilent = Boolean(
      v.is_silent || v.is_empty || (v.audio_level !== undefined && v.audio_level === 0 && !v.transcript)
    );
    const isArabic = Boolean(
      v.has_arabic_words || v.detected_language === "ar" || (v.transcript && /[\u0600-\u06FF]/.test(v.transcript))
    );
    if (isSilent) hasSilentNote = true;
    if (isEn && isArabic) hasArabicInEnglishRole = true;
  }

  let eng = 7.0;
  const level = (applicant?.english_level || "").toLowerCase();
  if (level.includes("c2") || level.includes("fluent") || level.includes("native")) eng = 9.0;
  else if (level.includes("c1") || level.includes("advanced")) eng = 8.5;
  else if (level.includes("b2") || level.includes("upper")) eng = 7.5;
  else if (level.includes("b1") || level.includes("intermediate")) eng = 6.0;
  else if (level.includes("a2") || level.includes("elementary") || level.includes("basic")) eng = 4.5;

  let comm = 7.0;
  if (voiceNotes.length > 0) comm += 1.0;
  if (applicant?.cv_data || applicant?.cv_path) comm += 0.5;

  const y = applicant?.experience_years ? Number(applicant.experience_years) : 0;
  let exp = 6.0;
  if (y >= 5) exp = 9.5;
  else if (y >= 3) exp = 8.5;
  else if (y >= 1) exp = 7.5;

  const jobTitle = offer?.title || "this role";
  let reason = `Self-reported ${applicant?.english_level || "B2"} English with ${y} yr(s) experience for ${jobTitle}.`;

  if (hasSilentNote) {
    eng = 1.0;
    comm = Math.min(comm, 3.0);
    reason = "Silent or empty voice recording detected; English fluency could not be verified.";
  } else if (hasArabicInEnglishRole) {
    eng = 2.0;
    comm = Math.min(comm, 3.5);
    reason = "Candidate spoke Arabic in an English-required voice assessment.";
  }

  eng = Math.max(0, Math.min(10, Math.round(eng * 10) / 10));
  comm = Math.max(0, Math.min(10, Math.round(comm * 10) / 10));
  exp = Math.max(0, Math.min(10, Math.round(exp * 10) / 10));

  return {
    english_score: eng,
    comm_score: comm,
    exp_score: exp,
    total_score: Math.round((eng + comm + exp) * 10) / 10,
    ai_reason: reason,
    ai_notes: reason,
    scoring_status: "fallback",
    scoring_model: "quickhire-criteria-engine",
  };
}

export async function evaluateCandidateWithModel({
  applicant,
  offer,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  applicant: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  offer: any;
}): Promise<ScoreEvaluationOutput> {
  const apiKey =
    process.env.OPENROUTER_API_KEY ||
    process.env.VITE_OPENROUTER_API_KEY ||
    "";

  if (!apiKey) {
    return deterministicFallbackScore(applicant, offer);
  }

  const model =
    process.env.OPENROUTER_MODEL ||
    process.env.VITE_OPENROUTER_MODEL ||
    DEFAULT_MODEL;

  const voiceNotesList: VoiceNoteInput[] = applicant.voice_notes || [];
  let hasSilentNote = false;
  let hasArabicInEnglishRole = false;

  const audioParts: Array<{ type: "input_audio"; input_audio: { data: string; format: string } }> = [];

  const voiceNoteDescriptions = await Promise.all(
    voiceNotesList.map(async (v, i) => {
      const requiredLang = v.lang || "English";
      const isEnglishRequired = requiredLang.toLowerCase().includes("en");
      const isArabicDetected = Boolean(
        v.has_arabic_words ||
          v.detected_language === "ar" ||
          (v.transcript && /[\u0600-\u06FF]/.test(v.transcript))
      );
      const isSilent = Boolean(
        v.is_silent ||
          v.is_empty ||
          (v.audio_level !== undefined && v.audio_level === 0 && !v.transcript)
      );

      if (isSilent) hasSilentNote = true;
      if (isEnglishRequired && isArabicDetected) hasArabicInEnglishRole = true;

      // Feed real audio to the multimodal model when available
      if (!isSilent) {
        let extracted = extractBase64Audio(v.data);
        if (!extracted && v.path?.startsWith("http")) {
          extracted = await fetchAudioAsBase64(v.path);
        }
        if (extracted && audioParts.length < 2) {
          audioParts.push({
            type: "input_audio",
            input_audio: extracted,
          });
        }
      }

      const lines = [`Voice Note #${i + 1} (Required Language: ${requiredLang}):`];
      if (isSilent) {
        lines.push(`- STATUS: [CRITICAL: EMPTY / SILENT RECORDING - NO AUDIBLE SPEECH DETECTED]`);
      } else if (isEnglishRequired && isArabicDetected) {
        lines.push(`- STATUS: [LANGUAGE MISMATCH: SPOKEN IN ARABIC INSTEAD OF REQUIRED ENGLISH]`);
        if (v.transcript) lines.push(`- Client Transcript: "${v.transcript}"`);
      } else if (v.transcript) {
        lines.push(`- STATUS: [AUDIBLE SPEECH ATTACHED]`);
        lines.push(`- Client Transcript: "${v.transcript}"`);
      } else {
        lines.push(`- STATUS: [Audio attached (${v.duration_seconds || "30+"}s) — listen directly to evaluate]`);
      }
      return lines.join("\n");
    })
  );

  const offerSummary = offer
    ? `Job Title: ${offer.title} at ${offer.company}
Category: ${offer.category || "Customer Support"}
Target Language: ${offer.language || "English"}
Location: ${offer.location || "Cairo, Egypt"}
Salary Offered: ${offer.salary_text || "Competitive"}
Mandatory Requirements:
${(offer.requirements || ["Fluency in English", "Customer-oriented mindset"]).map((r: string) => `- ${r}`).join("\n")}`
    : "Standard BPO Customer Operations Role (Requires B2/C1 English, clear communication)";

  const answersText = applicant.answers
    ? Object.entries(applicant.answers)
        .map(([q, a]) => `Q: ${q}\nA: ${typeof a === "object" ? JSON.stringify(a) : a}`)
        .join("\n")
    : "No additional custom questions answered.";

  const systemPrompt = `You are QuickHire Egypt's AI Recruitment Evaluator. Listen carefully to the attached candidate audio recording(s) (if present) and evaluate the candidate strictly against the job requirements.

MANDATORY SCORING RULES:
1. english_score (0.0 to 10.0):
   - If the audio is silent, blank noise, or has no speech: assign 0.0 to 1.5.
   - If the candidate speaks Arabic instead of required English: assign 1.0 to 3.0.
   - Otherwise grade real spoken fluency, pronunciation, grammar, and pace (B1: 5.0-6.4, B2: 6.5-7.9, C1: 8.0-8.9, C2: 9.0-10.0).
2. comm_score (0.0 to 10.0):
   - Grade clarity, structure, confidence, and customer-facing tone. Cap at 3.5 if silent or wrong language.
3. exp_score (0.0 to 10.0):
   - Grade relevant experience against job requirements.
4. total_score (0.0 to 30.0):
   - Must equal english_score + comm_score + exp_score.
5. ai_reason:
   - ONE crisp, direct sentence (max 22 words) explaining why a recruiter should interview or pass on this candidate based on what you actually heard.
6. transcript:
   - Accurate verbatim transcript of what the candidate said in the audio (or "[Silent]" if empty).

Respond with valid JSON ONLY (no markdown backticks):
{
  "english_score": 8.5,
  "comm_score": 8.0,
  "exp_score": 7.5,
  "total_score": 24.0,
  "ai_reason": "Clear C1 English with steady pacing and 2 years B2B outbound experience; ready for client interview.",
  "transcript": "Hello, my name is..."
}`;

  const userTextPrompt = `=== TARGET JOB ===
${offerSummary}

=== CANDIDATE ===
Name: ${applicant.full_name}
Declared English: ${applicant.english_level || "Not specified"}
Experience: ${applicant.experience_years ?? 0} years
Location: ${applicant.location || "Cairo"}
CV Attached: ${applicant.cv_path || applicant.cv_data ? "Yes" : "No"}

=== ANSWERS ===
${answersText}

=== VOICE NOTES ===
${voiceNoteDescriptions.length > 0 ? voiceNoteDescriptions.join("\n\n") : "No voice note submitted."}`;

  const callOpenRouter = async (includeAudio: boolean) => {
    const contentPayload =
      includeAudio && audioParts.length > 0
        ? [{ type: "text", text: userTextPrompt }, ...audioParts]
        : userTextPrompt;

    return fetch(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://quickhire-egypt.vercel.app",
        "X-Title": "QuickHire Egypt AI Scorer",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1000,
        temperature: 0.1,
        reasoning: { effort: "minimal" },
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: contentPayload },
        ],
      }),
    });
  };

  try {
    let openrouterRes = await callOpenRouter(true);
    // If multimodal audio fails (e.g., model/credit constraint), retry text-only before falling back
    if (!openrouterRes.ok && audioParts.length > 0) {
      openrouterRes = await callOpenRouter(false);
    }

    if (!openrouterRes.ok) {
      console.warn("[QuickHire Scorer] OpenRouter non-OK:", openrouterRes.status);
      return deterministicFallbackScore(applicant, offer);
    }

    const resJson = await openrouterRes.json();
    const rawContent = resJson.choices?.[0]?.message?.content || "";
    const cleaned = rawContent
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
    }

    if (!parsed) {
      return deterministicFallbackScore(applicant, offer);
    }

    let eng = Math.min(10, Math.max(0, Number(parsed.english_score) || 0));
    let comm = Math.min(10, Math.max(0, Number(parsed.comm_score) || 0));
    const exp = Math.min(10, Math.max(0, Number(parsed.exp_score) || 0));

    const modelTranscript = typeof parsed.transcript === "string" ? parsed.transcript.trim() : "";
    if (modelTranscript && /[\u0600-\u06FF]/.test(modelTranscript)) {
      const anyEn = voiceNotesList.some((v) => (v.lang || "en").toLowerCase().includes("en"));
      if (anyEn) hasArabicInEnglishRole = true;
    }

    if (hasSilentNote) {
      eng = Math.min(eng, 1.0);
      comm = Math.min(comm, 3.0);
    } else if (hasArabicInEnglishRole) {
      eng = Math.min(eng, 2.5);
      comm = Math.min(comm, 4.0);
    }

    const total = Math.round((eng + comm + exp) * 10) / 10;
    const reason =
      (typeof parsed.ai_reason === "string" && parsed.ai_reason.trim()) ||
      (typeof parsed.ai_notes === "string" && parsed.ai_notes.trim()) ||
      "Evaluated by QuickHire AI against role criteria.";

    const updatedTranscripts: Record<string, string> = { ...(applicant.transcripts || {}) };
    if (modelTranscript && voiceNotesList[0]?.lang) {
      updatedTranscripts[voiceNotesList[0].lang] = modelTranscript;
    }

    return {
      english_score: Math.round(eng * 10) / 10,
      comm_score: Math.round(comm * 10) / 10,
      exp_score: Math.round(exp * 10) / 10,
      total_score: total,
      ai_reason: reason,
      ai_notes: reason,
      transcripts: updatedTranscripts,
      scoring_status: "done",
      scoring_model: model,
    };
  } catch (err) {
    console.warn("[QuickHire Scorer] Evaluation error:", err);
    return deterministicFallbackScore(applicant, offer);
  }
}


export const config = {
  runtime: "nodejs",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const origin = req.headers.origin || req.headers.referer || "";
  if (origin) {
    const isAllowedOrigin =
      origin.includes("quickhire-eg.com") ||
      origin.includes("vercel.app") ||
      origin.includes("localhost") ||
      origin.includes("127.0.0.1");
    if (!isAllowedOrigin) {
      return res.status(403).json({ error: "Forbidden. Origin not permitted." });
    }
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { applicant, offer } = body || {};

    if (!applicant) {
      return res.status(400).json({ error: "Missing applicant data." });
    }

    const result = await evaluateCandidateWithModel({ applicant, offer });
    return res.status(200).json(result);
  } catch (err: any) {
    console.error("[QuickHire Serverless] Error:", err);
    return res.status(500).json({ error: err?.message || "Scoring failed." });
  }
}

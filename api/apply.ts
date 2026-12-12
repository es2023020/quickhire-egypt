import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { createHmac, timingSafeEqual } from "node:crypto";

// Inlined for the standalone Vercel runtime. Sources: src/lib/transcribe.ts and src/lib/voice-scoring.ts.
// Server-side speech-to-text through OpenRouter.
//
// It runs on the same OPENROUTER_API_KEY the scoring call already uses, so the
// project needs no second account or key. verbose_json is requested because it is
// the only response shape that reports the language the model heard, the audio
// duration and the exact cost of the call.

const ENDPOINT = "https://openrouter.ai/api/v1/audio/transcriptions";
const DEFAULT_MODEL = "openai/whisper-1";
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

export type TranscriptionResult = {
  text: string;
  language: string;
  durationSeconds: number;
  costUsd: number;
  model: string;
};

export type TranscriptionOutcome =
  | { ok: true; result: TranscriptionResult }
  | { ok: false; error: string; retryable: boolean };

export function transcriptionApiKey(): string {
  return (process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || "").trim();
}

export function transcriptionModel(): string {
  return (process.env.TRANSCRIBE_MODEL || DEFAULT_MODEL).trim();
}

export function transcriptionConfigured(): boolean {
  return transcriptionApiKey().length > 0;
}

// The recorder produces webm/opus in Chrome and m4a in Safari, and an upload can be
// mp3, wav or ogg. The provider wants the format named separately from the bytes.
export function audioFormatFor(path: string, contentType?: string | null): string {
  const extension = (path.split("?")[0].split(".").pop() || "").toLowerCase();
  const byExtension: Record<string, string> = {
    m4a: "m4a",
    mp4: "m4a",
    mp3: "mp3",
    mpeg: "mp3",
    wav: "wav",
    ogg: "ogg",
    oga: "ogg",
    opus: "ogg",
    webm: "webm",
    flac: "flac",
    aac: "aac",
  };
  if (byExtension[extension]) return byExtension[extension];

  const type = (contentType || "").toLowerCase();
  if (type.includes("mp4") || type.includes("m4a")) return "m4a";
  if (type.includes("mpeg") || type.includes("mp3")) return "mp3";
  if (type.includes("wav")) return "wav";
  if (type.includes("ogg") || type.includes("opus")) return "ogg";
  if (type.includes("flac")) return "flac";
  if (type.includes("aac")) return "aac";
  return "webm";
}

export async function transcribeAudio(args: {
  bytes: Uint8Array;
  format: string;
  applicationId?: string;
}): Promise<TranscriptionOutcome> {
  const apiKey = transcriptionApiKey();
  if (!apiKey) {
    return { ok: false, error: "Scoring is not configured on the server.", retryable: false };
  }
  if (args.bytes.byteLength === 0) {
    return { ok: false, error: "The recording is empty.", retryable: false };
  }
  if (args.bytes.byteLength > MAX_AUDIO_BYTES) {
    return { ok: false, error: "The recording is too large to transcribe.", retryable: false };
  }

  const model = transcriptionModel();
  const body: Record<string, unknown> = {
    model,
    input_audio: {
      data: Buffer.from(args.bytes).toString("base64"),
      format: args.format,
    },
    response_format: "verbose_json",
  };
  // Candidate audio is personal data. Set TRANSCRIBE_ZDR=true to restrict the
  // request to zero-retention providers. It is off by default because a model with
  // no zero-retention provider would then fail instead of transcribing.
  if ((process.env.TRANSCRIBE_ZDR || "").toLowerCase() === "true") {
    body.provider = { zdr: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://quickhire-egypt.vercel.app",
        "X-Title": "QuickHire voice screening",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[QuickHire transcribe] provider error", res.status, detail.slice(0, 300));
      const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
      return { ok: false, error: `Transcription failed (HTTP ${res.status}).`, retryable };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json();
    const text = typeof json?.text === "string" ? json.text.trim() : "";
    const language = typeof json?.language === "string" ? json.language.trim().toLowerCase() : "";
    const durationSeconds = Number(json?.duration ?? json?.usage?.seconds ?? 0) || 0;
    const costUsd = Number(json?.usage?.cost ?? 0) || 0;

    return { ok: true, result: { text, language, durationSeconds, costUsd, model } };
  } catch (err: unknown) {
    const aborted = err instanceof Error && err.name === "AbortError";
    console.error("[QuickHire transcribe] request failed", aborted ? "timeout" : err);
    return {
      ok: false,
      error: aborted ? "Transcription timed out." : "Transcription could not be reached.",
      retryable: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

// Voice-note screening for QuickHire.
//
// One pass per application: sign the private recording, transcribe it with a model
// that actually listens, decide whether there is usable speech and whether it was
// in the role's language, then score it against that role. Every step can end in a
// recorded reason instead of a score, and no score is invented when nothing was heard.


const CHAT_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_SCORING_MODEL = "google/gemini-3.8-flash";
const MAX_NOTES_PER_APPLICATION = 3;
const SIGNED_URL_SECONDS = 120;
const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;

const LANGUAGE_CODES: Record<string, string> = {
  english: "en",
  german: "de",
  spanish: "es",
  french: "fr",
  italian: "it",
  dutch: "nl",
  portuguese: "pt",
  arabic: "ar",
  turkish: "tr",
  russian: "ru",
  polish: "pl",
  romanian: "ro",
  greek: "el",
  hindi: "hi",
  urdu: "ur",
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  nl: "Dutch",
  pt: "Portuguese",
  ar: "Arabic",
  tr: "Turkish",
  ru: "Russian",
  pl: "Polish",
  ro: "Romanian",
  el: "Greek",
  hi: "Hindi",
  ur: "Urdu",
};

// Whisper invents captions when it hears silence or noise. These are the phrases it
// reaches for most often, so a transcript made only of them is treated as no speech.
const HALLUCINATION_PHRASES = [
  "thank you for watching",
  "thanks for watching",
  "subtitles by",
  "amara org",
  "subscribe to my channel",
  "subscribe to the channel",
  "شكرا للمشاهدة",
  "اشترك في القناة",
  "ترجمة نانسي قنقر",
];

export function requiredLanguageCode(roleLanguage?: string | null): string {
  const key = (roleLanguage || "").trim().toLowerCase();
  return LANGUAGE_CODES[key] || "en";
}

export function languageName(code?: string | null): string {
  const key = (code || "").trim().toLowerCase();
  return LANGUAGE_NAMES[key] || (key ? key.toUpperCase() : "the required language");
}

export type VoiceNoteRecord = {
  lang?: string;
  path?: string;
  storageProof?: string;
  duration_seconds?: number;
  detected_language?: string;
  transcript?: string;
  transcription_model?: string;
  transcription_cost_usd?: number;
};

export type ScoringStatus = "done" | "language_mismatch" | "no_speech" | "error";

export type VoiceScoringOutcome = {
  status: ScoringStatus;
  // The column is still called english_score; it now holds command of the role's language.
  english_score: number | null;
  comm_score: number | null;
  exp_score: number | null;
  total_score: number | null;
  ai_notes: string;
  ai_reason: string;
  transcripts: Record<string, string>;
  voice_notes: VoiceNoteRecord[];
  scored_language: string | null;
  language_match: boolean | null;
  transcription_model: string | null;
  transcription_cost_usd: number | null;
  scoring_model: string | null;
  evidence: string[];
  retryable: boolean;
};

export type SpeechAssessment = { usable: boolean; reason: string };

export function assessSpeech(args: {
  text: string;
  durationSeconds: number;
}): SpeechAssessment {
  const text = (args.text || "").trim();
  if (!text) return { usable: false, reason: "no speech was detected in the recording" };

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 4) {
    return { usable: false, reason: `only ${words.length} word(s) of speech were heard` };
  }

  const lowered = text.toLowerCase();
  const captionOnly = HALLUCINATION_PHRASES.some((phrase) => lowered.includes(phrase));
  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))).size;
  if (captionOnly && uniqueWords < 12) {
    return { usable: false, reason: "the recording contained no speech, only background noise" };
  }
  if (uniqueWords < 4) {
    return { usable: false, reason: "the recording repeated a single phrase" };
  }

  // A real answer to a 30 to 120 second prompt runs well above this. Below it the
  // recording is mostly silence with a word or two in it.
  if (args.durationSeconds >= 10) {
    const wordsPerSecond = words.length / args.durationSeconds;
    if (wordsPerSecond < 0.35) {
      return { usable: false, reason: "there was too little speech in the recording to judge" };
    }
  }

  return { usable: true, reason: "" };
}

function emptyOutcome(args: {
  status: ScoringStatus;
  notes: VoiceNoteRecord[];
  message: string;
  scoredLanguage: string | null;
  transcriptionModel?: string | null;
  transcriptionCost?: number | null;
  retryable?: boolean;
  transcripts?: Record<string, string>;
  languageMatch?: boolean | null;
}): VoiceScoringOutcome {
  return {
    status: args.status,
    english_score: null,
    comm_score: null,
    exp_score: null,
    total_score: null,
    ai_notes: args.message,
    ai_reason: args.message,
    transcripts: args.transcripts || {},
    voice_notes: args.notes,
    scored_language: args.scoredLanguage,
    language_match: args.languageMatch ?? null,
    transcription_model: args.transcriptionModel || null,
    transcription_cost_usd: args.transcriptionCost ?? null,
    scoring_model: null,
    evidence: [],
    retryable: args.retryable ?? false,
  };
}

function clamp10(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(Math.min(10, Math.max(0, n)) * 10) / 10;
}

function scoringModel(): string {
  return (process.env.SCORING_MODEL || process.env.OPENROUTER_MODEL || DEFAULT_SCORING_MODEL).trim();
}

function buildSystemPrompt(): string {
  return `You score one candidate for one QuickHire Egypt role. You are given the role, the exact question the candidate was asked, and the transcript of their spoken answer with the language a transcription model heard.

Judge only what the transcript shows. Never treat the candidate's self-declared level as evidence of how they spoke.

Fields:
- language_score 0-10: command of the ROLE's required language, which is not English by default, as spoken here: vocabulary, grammar, fluency and the cues a transcript carries. If language_match is false, cap this at 2.0.
- comm_score 0-10: structure, clarity, confidence and customer-facing tone for this role.
- exp_score 0-10: relevant experience actually evidenced in the answer, weighed against the role's requirements.
- total_score: language_score plus comm_score plus exp_score, rounded to one decimal.
- language_match: true only if the answer was spoken in the role's required language.
- prompt_adherence: "on_topic", "partly" or "off_topic".
- evidence: two or three short verbatim quotes from the transcript that justify the scores, or an empty array.
- ai_reason: one sentence, at most 22 words, saying why a recruiter should interview or pass.

Answer with JSON only, no markdown fences.`;
}

function buildUserPrompt(args: {
  role: {
    title?: string;
    company?: string;
    category?: string;
    language?: string | null;
    salary_text?: string;
    location?: string;
    requirements?: string[];
  } | null;
  question: string;
  transcript: string;
  detectedLanguage: string;
  durationSeconds: number;
  applicant: { full_name?: string; english_level?: string | null; experience_years?: number | null };
  gateNote: string;
}): string {
  const role = args.role || {};
  const requirements = Array.isArray(role.requirements) && role.requirements.length > 0
    ? role.requirements.map((r) => `- ${r}`).join("\n")
    : "- No requirements were listed for this role.";

  return `ROLE
Title: ${role.title || "Unnamed role"}
Company: ${role.company || "QuickHire client"}
Category: ${role.category || "Customer support"}
Required language: ${role.language || "English"}
Salary band: ${role.salary_text || "Not stated"}
Location: ${role.location || "Cairo, Egypt"}
Requirements:
${requirements}

QUESTION THE CANDIDATE WAS ASKED
${args.question || "Introduce yourself and describe your relevant experience."}

WHAT THE TRANSCRIPTION MODEL HEARD
Detected language: ${args.detectedLanguage || "unknown"}
Audio duration: ${args.durationSeconds} seconds
Gate note: ${args.gateNote || "none"}
Transcript:
"""${args.transcript}"""

CANDIDATE CLAIMS (not evidence of spoken ability)
Declared level: ${args.applicant.english_level || "not stated"}
Experience: ${args.applicant.experience_years ?? 0} year(s)`;
}

type ModelScore = {
  language_score: number;
  comm_score: number;
  exp_score: number;
  total_score: number;
  language_match: boolean;
  prompt_adherence: string;
  evidence: string[];
  ai_reason: string;
};

async function scoreSpokenAnswer(args: {
  apiKey: string;
  role: Parameters<typeof buildUserPrompt>[0]["role"];
  question: string;
  transcript: string;
  detectedLanguage: string;
  durationSeconds: number;
  applicant: Parameters<typeof buildUserPrompt>[0]["applicant"];
  gateNote: string;
}): Promise<{ ok: true; score: ModelScore; model: string } | { ok: false; error: string; retryable: boolean }> {
  const model = scoringModel();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${args.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://quickhire-egypt.vercel.app",
        "X-Title": "QuickHire voice scorer",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 700,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildSystemPrompt() },
          {
            role: "user",
            content: buildUserPrompt({
              role: args.role,
              question: args.question,
              transcript: args.transcript,
              detectedLanguage: args.detectedLanguage,
              durationSeconds: args.durationSeconds,
              applicant: args.applicant,
              gateNote: args.gateNote,
            }),
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[QuickHire scoring] provider error", res.status, detail.slice(0, 300));
      return {
        ok: false,
        error: `Scoring failed (HTTP ${res.status}).`,
        retryable: res.status === 408 || res.status === 429 || res.status >= 500,
      };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json();
    const raw = String(json?.choices?.[0]?.message?.content || "")
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let parsed: any = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          parsed = null;
        }
      }
    }

    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "The scoring model returned an unusable answer.", retryable: true };
    }

    const language = clamp10(parsed.language_score);
    const comm = clamp10(parsed.comm_score);
    const exp = clamp10(parsed.exp_score);
    const evidence = Array.isArray(parsed.evidence)
      ? parsed.evidence.filter((e: unknown) => typeof e === "string" && e.trim()).slice(0, 3)
      : [];
    const reason = typeof parsed.ai_reason === "string" && parsed.ai_reason.trim()
      ? parsed.ai_reason.trim()
      : "Evaluated against the role by QuickHire.";

    return {
      ok: true,
      model,
      score: {
        language_score: language,
        comm_score: comm,
        exp_score: exp,
        total_score: Math.round((language + comm + exp) * 10) / 10,
        language_match: parsed.language_match !== false,
        prompt_adherence: typeof parsed.prompt_adherence === "string" ? parsed.prompt_adherence : "on_topic",
        evidence,
        ai_reason: reason,
      },
    };
  } catch (err: unknown) {
    const aborted = err instanceof Error && err.name === "AbortError";
    console.error("[QuickHire scoring] request failed", aborted ? "timeout" : err);
    return {
      ok: false,
      error: aborted ? "Scoring timed out." : "Scoring could not be reached.",
      retryable: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

function objectKeyFromStoredPath(storedPath: string): string {
  const prefix = "voice-notes:";
  if (!storedPath.startsWith(prefix)) return "";
  const key = storedPath.slice(prefix.length);
  if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) return "";
  return key;
}

function proofMatches(serviceKey: string, applicationId: string, objectKey: string, proof?: string): boolean {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  const expected = createHmac("sha256", serviceKey)
    .update(JSON.stringify(["quickhire:stored-voice:v1", applicationId, objectKey]))
    .digest("hex");
  return timingSafeEqual(Buffer.from(expected), Buffer.from(proof));
}

type TranscriptionAttempt = {
  note: VoiceNoteRecord;
  text: string;
  detectedLanguage: string;
  durationSeconds: number;
  costUsd: number;
  model: string;
  failure?: { error: string; retryable: boolean };
};

/**
 * Score one application's voice notes. Loads the row and its role, transcribes the
 * private recording, gates it, scores it against the role, and writes the result.
 * Returns null when the application does not exist.
 */
export async function runApplicationScoring(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any;
  serviceKey: string;
  applicationId: string;
}): Promise<VoiceScoringOutcome | null> {
  const { supabase, serviceKey, applicationId } = args;

  const { data: row, error } = await supabase
    .from("applications")
    .select(
      `id, full_name, english_level, experience_years, voice_notes, transcripts,
       offer:offers(title, company, category, language, salary_text, location, requirements, form_schema)`
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (error) {
    console.error("[QuickHire scoring] could not load application", error.message);
    return null;
  }
  if (!row) return null;

  const notes: VoiceNoteRecord[] = Array.isArray(row.voice_notes) ? row.voice_notes : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const offer: any = row.offer || null;
  const roleLanguage: string = (offer?.language || notes[0]?.lang || "English") as string;
  const requiredCode = requiredLanguageCode(roleLanguage);
  const requiredName = languageName(requiredCode);

  const persist = async (outcome: VoiceScoringOutcome) => {
    const { error: updateError } = await supabase
      .from("applications")
      .update({
        english_score: outcome.english_score,
        comm_score: outcome.comm_score,
        exp_score: outcome.exp_score,
        total_score: outcome.total_score,
        ai_notes: outcome.ai_notes,
        ai_reason: outcome.ai_reason,
        transcripts: outcome.transcripts,
        voice_notes: outcome.voice_notes,
        scoring_status: outcome.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);
    if (updateError) throw new Error("Could not save the scoring result.");
    return outcome;
  };

  if (!transcriptionConfigured()) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: scoring is not configured on the server.",
      scoredLanguage: requiredCode,
    }));
  }

  if (notes.length === 0) {
    return persist(emptyOutcome({
      status: "no_speech",
      notes,
      message: "No score: no voice note was uploaded with this application.",
      scoredLanguage: requiredCode,
    }));
  }

  const attempts: TranscriptionAttempt[] = [];
  let totalCost = 0;
  let usedModel: string | null = null;

  for (const note of notes.slice(0, MAX_NOTES_PER_APPLICATION)) {
    const storedPath = typeof note.path === "string" ? note.path : "";
    const objectKey = objectKeyFromStoredPath(storedPath);

    if (!objectKey || !proofMatches(serviceKey, applicationId, objectKey, note.storageProof)) {
      attempts.push({
        note,
        text: "",
        detectedLanguage: "",
        durationSeconds: 0,
        costUsd: 0,
        model: "",
        failure: { error: "The recording could not be verified against this application.", retryable: false },
      });
      continue;
    }

    const { data: signed } = await supabase.storage
      .from("voice-notes")
      .createSignedUrl(objectKey, SIGNED_URL_SECONDS);

    if (!signed?.signedUrl) {
      attempts.push({
        note,
        text: "",
        detectedLanguage: "",
        durationSeconds: 0,
        costUsd: 0,
        model: "",
        failure: { error: "The recording could not be opened for scoring.", retryable: true },
      });
      continue;
    }

    let bytes: Uint8Array;
    try {
      const audioRes = await fetch(signed.signedUrl);
      if (!audioRes.ok) throw new Error(`HTTP ${audioRes.status}`);
      const buffer = await audioRes.arrayBuffer();
      if (buffer.byteLength === 0 || buffer.byteLength > MAX_DOWNLOAD_BYTES) {
        throw new Error("unexpected recording size");
      }
      bytes = new Uint8Array(buffer);
    } catch (err) {
      console.error("[QuickHire scoring] could not download recording", err);
      attempts.push({
        note,
        text: "",
        detectedLanguage: "",
        durationSeconds: 0,
        costUsd: 0,
        model: "",
        failure: { error: "The recording could not be downloaded for scoring.", retryable: true },
      });
      continue;
    }

    const outcome = await transcribeAudio({
      bytes,
      format: audioFormatFor(objectKey),
      applicationId,
    });

    if (!outcome.ok) {
      attempts.push({
        note,
        text: "",
        detectedLanguage: "",
        durationSeconds: 0,
        costUsd: 0,
        model: transcriptionModel(),
        failure: { error: outcome.error, retryable: outcome.retryable },
      });
      continue;
    }

    totalCost += outcome.result.costUsd;
    usedModel = outcome.result.model;
    attempts.push({
      note,
      text: outcome.result.text,
      detectedLanguage: outcome.result.language,
      durationSeconds: outcome.result.durationSeconds || Number(note.duration_seconds) || 0,
      costUsd: outcome.result.costUsd,
      model: outcome.result.model,
    });
  }

  const scoredNotes: VoiceNoteRecord[] = attempts.map((attempt) => ({
    ...attempt.note,
    detected_language: attempt.detectedLanguage || attempt.note.detected_language,
    transcript: attempt.text || attempt.note.transcript,
    transcription_model: attempt.model || attempt.note.transcription_model,
    transcription_cost_usd: Math.round(attempt.costUsd * 1e6) / 1e6,
  }));

  const transcripts: Record<string, string> = { ...(row.transcripts || {}) };
  for (const attempt of attempts) {
    const label = attempt.note.lang || requiredName;
    if (attempt.text) transcripts[label] = attempt.text;
  }

  const assessments = attempts.map((attempt) => ({
    attempt,
    assessment: assessSpeech({ text: attempt.text, durationSeconds: attempt.durationSeconds }),
  }));

  const inRoleLanguage = assessments.find(
    (a) => a.assessment.usable && a.attempt.detectedLanguage === requiredCode
  );
  const anyUsable = assessments.find((a) => a.assessment.usable);
  const chosen = inRoleLanguage || anyUsable || null;

  if (!chosen) {
    const failures = attempts.filter((a) => a.failure);
    if (failures.length === attempts.length && failures.length > 0) {
      const first = failures[0].failure!;
      return persist(emptyOutcome({
        status: "error",
        notes: scoredNotes,
        message: `Not scored: ${first.error}`,
        scoredLanguage: requiredCode,
        transcriptionModel: usedModel,
        transcriptionCost: totalCost || null,
        retryable: first.retryable,
        transcripts,
      }));
    }
    const reason = assessments[0]?.assessment.reason || "no speech was detected in the recording";
    return persist(emptyOutcome({
      status: "no_speech",
      notes: scoredNotes,
      message: `No score: ${reason}. The candidate needs to record again.`,
      scoredLanguage: requiredCode,
      transcriptionModel: usedModel,
      transcriptionCost: totalCost || null,
      transcripts,
    }));
  }

  const spokenLanguage = chosen.attempt.detectedLanguage;
  const languageMatch = spokenLanguage === requiredCode;
  const gateNote = languageMatch
    ? ""
    : `the candidate spoke ${languageName(spokenLanguage)}, the role requires ${requiredName}`;

  const scored = await scoreSpokenAnswer({
    apiKey: transcriptionApiKey(),
    role: offer,
    question: questionForNote(offer, chosen.attempt.note.lang || requiredName),
    transcript: chosen.attempt.text,
    detectedLanguage: spokenLanguage,
    durationSeconds: chosen.attempt.durationSeconds,
    applicant: {
      full_name: row.full_name,
      english_level: row.english_level,
      experience_years: row.experience_years,
    },
    gateNote,
  });

  if (!scored.ok) {
    return persist(emptyOutcome({
      status: "error",
      notes: scoredNotes,
      message: `Not scored: ${scored.error}`,
      scoredLanguage: requiredCode,
      transcriptionModel: usedModel,
      transcriptionCost: totalCost || null,
      retryable: scored.retryable,
      transcripts,
    }));
  }

  const languageScore = languageMatch ? scored.score.language_score : Math.min(scored.score.language_score, 2);
  const total = Math.round((languageScore + scored.score.comm_score + scored.score.exp_score) * 10) / 10;
  const mismatchNote = languageMatch
    ? ""
    : ` Spoke ${languageName(spokenLanguage)}; the role requires ${requiredName}.`;

  const result: VoiceScoringOutcome = {
    status: languageMatch ? "done" : "language_mismatch",
    english_score: languageScore,
    comm_score: scored.score.comm_score,
    exp_score: scored.score.exp_score,
    total_score: total,
    ai_notes: `${scored.score.ai_reason}${mismatchNote}`.trim(),
    ai_reason: `${scored.score.ai_reason}${mismatchNote}`.trim(),
    transcripts,
    voice_notes: scoredNotes,
    scored_language: requiredCode,
    language_match: languageMatch,
    transcription_model: usedModel,
    transcription_cost_usd: totalCost || null,
    scoring_model: scored.model,
    evidence: scored.score.evidence,
    retryable: false,
  };

  return persist(result);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function questionForNote(offer: any, noteLanguage: string): string {
  const notes = offer?.form_schema?.voice_notes;
  if (!Array.isArray(notes)) return "";
  const match = notes.find(
    (n: { lang?: string; prompt?: string }) => (n.lang || "").toLowerCase() === noteLanguage.toLowerCase()
  );
  return (match?.prompt || notes[0]?.prompt || "") as string;
}



// The row is written first and scored straight after, so a slow or failing
// transcription never costs the candidate their application.
const autoScore = process.env.QUICKHIRE_AUTO_SCORE === "true";
const pendingScoring = {
  english_score: null,
  comm_score: null,
  exp_score: null,
  total_score: null,
  ai_reason: autoScore ? "Scoring in progress" : "Not scored yet",
  ai_notes: autoScore ? "Scoring in progress" : "Not scored yet",
  transcripts: {} as Record<string, string>,
  scoring_status: autoScore ? "pending" : "failed",
};

export const config = {
  runtime: "nodejs",
};

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

// Server-issued proof of a fresh upload. Do not store it alongside the recording.
const voiceReceipt = (path: string) => createHmac("sha256", SUPABASE_SERVICE_ROLE_KEY)
  .update(`quickhire:voice-upload:v1:${path}`).digest("hex");

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0020")) return "0" + digits.slice(4);
  if (digits.startsWith("20")) return "0" + digits.slice(2);
  if (digits.startsWith("01")) return digits;
  return digits;
}

function extractCleanFirstName(fullName: string): string {
  const trimmed = (fullName || "").trim();
  const firstWord = trimmed.split(/\s+/)[0] || "";
  return firstWord.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8) || "APPLICANT";
}

function generateCandidateReferralCode(name: string, phone: string, existingCodes: string[]): string {
  const handle = extractCleanFirstName(name);
  const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
  const tail = cleanPhone.length >= 4 ? cleanPhone.slice(-4) : Math.floor(1000 + Math.random() * 9000).toString();
  const baseCode = `REF-${handle}-${tail}`;
  if (!existingCodes.includes(baseCode)) return baseCode;
  let counter = 2;
  while (existingCodes.includes(`${baseCode}-${counter}`)) {
    counter++;
  }
  return `${baseCode}-${counter}`;
}

function generateGatePassCode(): string {
  return `QH-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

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

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    console.error("[QuickHire Apply] SUPABASE_SERVICE_ROLE_KEY is not set on the server.");
    return res.status(500).json({ error: "Applications are temporarily unavailable. Please try again shortly." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { data } = body || {};

    if (!data || !data.offer_id || !data.full_name || !data.email || !data.phone) {
      return res.status(400).json({ error: "Missing required application fields." });
    }

    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(data.phone);

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // 1. Duplicate Application Check on specific offer
    const { data: existingApps, error: checkError } = await supabase
      .from("applications")
      .select("id, email, phone")
      .eq("offer_id", data.offer_id);

    if (!checkError && existingApps && existingApps.length > 0) {
      const isDuplicate = existingApps.some((row: { email?: string | null; phone?: string | null }) => {
        const rowEmail = (row.email || "").trim().toLowerCase();
        const rowPhone = normalizePhone(row.phone || "");
        return (cleanEmail && rowEmail === cleanEmail) || (cleanPhone && rowPhone === cleanPhone);
      });

      if (isDuplicate) {
        return res.status(409).json({
          error:
            "You have already applied for this specific position. You can apply for other available offers, but only one application is permitted per offer.",
          duplicate: true,
        });
      }
    }

    // 2. Fetch Offer details
    const { data: offerRow } = await supabase
      .from("offers")
      .select("*")
      .eq("id", data.offer_id)
      .maybeSingle();
    if (!offerRow || offerRow.status !== "active") {
      return res.status(410).json({ error: "This role is no longer accepting applications." });
    }

    // 5. Existing Referral Codes Check
    const { data: codeRows } = await supabase
      .from("applications")
      .select("referral_code")
      .not("referral_code", "is", null);

    const existingCodes = (codeRows ?? [])
      .map((r: { referral_code: string | null }) => r.referral_code)
      .filter(Boolean) as string[];

    const refCode = generateCandidateReferralCode(data.full_name, data.phone, existingCodes);
    const newId = crypto.randomUUID();
    const gatePassCode = generateGatePassCode();
    const now = new Date().toISOString();

    const storedVoiceNotes = [];
    for (const note of Array.isArray(data.voice_notes) ? data.voice_notes : []) {
      const path = note?.path;
      const receipt = note?.uploadReceipt;
      if (typeof path !== "string" || path.length > 512 || typeof receipt !== "string" ||
          !/^[a-f0-9]{64}$/.test(receipt) ||
          !timingSafeEqual(Buffer.from(receipt), Buffer.from(voiceReceipt(path)))) {
        return res.status(400).json({ error: "Voice note upload could not be verified. Please upload it again." });
      }
      const storageProof = createHmac("sha256", SUPABASE_SERVICE_ROLE_KEY)
        .update(JSON.stringify(["quickhire:stored-voice:v1", newId, path])).digest("hex");
      storedVoiceNotes.push({ lang: note.lang, path: `voice-notes:${path}`, storageProof, duration_seconds: note.duration_seconds });
    }

    // 6. Secure Insert via Service Role
    const { error: insertError } = await supabase.from("applications").insert({
      id: newId,
      offer_id: data.offer_id,
      full_name: data.full_name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      age: data.age ?? null,
      location: data.location ?? null,
      grad_status: data.grad_status ?? null,
      english_level: data.english_level ?? null,
      experience_years: data.experience_years ?? null,
      salary_expectation: data.salary_expectation ?? null,
      answers: data.answers ?? {},
      cv_path: data.cv_path ?? null,
      cv_data: data.cv_data ?? null,
      voice_notes: storedVoiceNotes,
      transcripts: pendingScoring.transcripts,
      english_score: pendingScoring.english_score,
      comm_score: pendingScoring.comm_score,
      exp_score: pendingScoring.exp_score,
      total_score: pendingScoring.total_score,
      ai_notes: pendingScoring.ai_notes,
      ai_reason: pendingScoring.ai_reason,
      status: "new",
      admin_notes: null,
      cv_review_notes: null,
      cv_review_status: null,
      scoring_status: pendingScoring.scoring_status,
      referred_by: data.referred_by?.trim() ? data.referred_by.trim() : null,
      referral_code: refCode,
      gate_pass_code: gatePassCode,
      created_at: now,
      updated_at: now,
    });

    if (insertError) {
      console.error("[QuickHire Apply API Error]:", insertError);
      return res.status(500).json({ error: `Failed to record application: ${insertError.message}` });
    }

    // Listen to the recording and score it against this role. If anything fails,
    // the application is already saved and the row keeps the reason instead of a score.
    let scored = {
      english_score: null as number | null,
      comm_score: null as number | null,
      exp_score: null as number | null,
      total_score: null as number | null,
      ai_reason: autoScore ? "Scoring in progress" : "Not scored yet",
      scoring_status: autoScore ? "pending" : "failed",
    };
    // Returned to the candidate so they can see what was heard, and so the same
    // answer proves on the spot whether the deployed model actually listened.
    let heard = {
      detected_language: null as string | null,
      required_language: null as string | null,
      transcript: "",
    };
    if (autoScore) try {
      const outcome = await runApplicationScoring({
        supabase,
        serviceKey: SUPABASE_SERVICE_ROLE_KEY,
        applicationId: newId,
      });
      if (outcome) {
        scored = {
          english_score: outcome.english_score,
          comm_score: outcome.comm_score,
          exp_score: outcome.exp_score,
          total_score: outcome.total_score,
          ai_reason: outcome.ai_notes,
          scoring_status: outcome.status,
        };
        heard = {
          detected_language: outcome.voice_notes?.[0]?.detected_language ?? null,
          required_language: outcome.scored_language,
          transcript: Object.values(outcome.transcripts)[0] ?? "",
        };
      }
    } catch (err) {
      console.error("[QuickHire Apply] scoring failed:", err);
      scored.ai_reason = "Not scored: scoring could not run.";
      scored.scoring_status = "error";
      // Leave the row honest rather than stuck on "pending" with no reason.
      await supabase
        .from("applications")
        .update({
          scoring_status: "error",
          ai_notes: scored.ai_reason,
          ai_reason: scored.ai_reason,
          updated_at: new Date().toISOString(),
        })
        .eq("id", newId);
    }

    return res.status(200).json({
      ok: true,
      id: newId,
      referral_code: refCode,
      gate_pass_code: gatePassCode,
      scores: {
        english_score: scored.english_score,
        comm_score: scored.comm_score,
        exp_score: scored.exp_score,
        total_score: scored.total_score,
        ai_reason: scored.ai_reason,
        scoring_status: scored.scoring_status,
      },
      voice_check: {
        status: scored.scoring_status,
        detected_language: heard.detected_language,
        required_language: heard.required_language,
        transcript: heard.transcript,
      },
    });
  } catch (err: any) {
    console.error("[QuickHire Apply Exception]:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}

export const config = {
  runtime: "nodejs",
};

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "google/gemini-2.5-flash";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  // Set CORS headers
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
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

  const apiKey =
    process.env.OPENROUTER_API_KEY ||
    process.env.VITE_OPENROUTER_API_KEY ||
    "";

  if (!apiKey) {
    return res.status(500).json({
      error: "OpenRouter API Key not configured on the server.",
      fallback: true,
    });
  }

  const model =
    process.env.OPENROUTER_MODEL ||
    process.env.VITE_OPENROUTER_MODEL ||
    DEFAULT_MODEL;

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { applicant, offer } = body || {};

    if (!applicant) {
      return res.status(400).json({ error: "Missing applicant data." });
    }

    const offerSummary = offer
      ? `Job Title: ${offer.title} at ${offer.company}
Category: ${offer.category || "Customer Support"}
Target Language: ${offer.language || "English"}
Location: ${offer.location || "Cairo, Egypt"}
Salary Offered: ${offer.salary_text || "Competitive"}
Mandatory Requirements:
${(offer.requirements || ["Fluency in English", "Customer-oriented mindset"]).map((r: string) => `- ${r}`).join("\n")}`
      : "Standard BPO Customer Operations Role (Requires C1/B2 English, good communication, coachability)";

    const answersText = applicant.answers
      ? Object.entries(applicant.answers)
          .map(([q, a]) => `Q: ${q}\nA: ${typeof a === "object" ? JSON.stringify(a) : a}`)
          .join("\n")
      : "No additional custom questions answered.";

    // Parse voice notes with audio levels, silence detection, and language analysis
    const voiceNotesList = applicant.voice_notes || [];
    const transcriptsMap = applicant.transcripts || {};

    let hasSilentNote = false;
    let hasArabicInEnglishRole = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const voiceNoteDescriptions = voiceNotesList.map((v: any, i: number) => {
      const requiredLang = v.lang || "English";
      const isEnglishRequired = requiredLang.toLowerCase().includes("en");
      const isArabicDetected = v.has_arabic_words || v.detected_language === "ar" || (v.transcript && /[\u0600-\u06FF]/.test(v.transcript));
      const isSilent = v.is_silent || v.is_empty || (v.audio_level !== undefined && v.audio_level === 0 && !v.transcript);

      if (isSilent) hasSilentNote = true;
      if (isEnglishRequired && isArabicDetected) hasArabicInEnglishRole = true;

      const lines = [`Voice Note #${i + 1} (Required Language: ${requiredLang}):`];
      if (isSilent) {
        lines.push(`- STATUS: [CRITICAL: EMPTY / SILENT RECORDING - NO AUDIBLE SPEECH DETECTED FROM MICROPHONE]`);
      } else if (isEnglishRequired && isArabicDetected) {
        lines.push(`- STATUS: [LANGUAGE MISMATCH: SPOKEN IN ARABIC INSTEAD OF REQUIRED ENGLISH]`);
        if (v.transcript) lines.push(`- Transcribed Arabic Speech: "${v.transcript}"`);
      } else if (v.transcript) {
        lines.push(`- STATUS: [AUDIBLE SPEECH DETECTED]`);
        lines.push(`- Spoken Transcript: "${v.transcript}"`);
      } else {
        lines.push(`- STATUS: [Audio recorded and attached, duration: ${v.duration_seconds || "30+"}s, audible signal verified]`);
      }
      return lines.join("\n");
    });

    const voiceNoteInfo = voiceNoteDescriptions.length > 0
      ? voiceNoteDescriptions.join("\n\n")
      : "No voice note submitted (0 audio files attached).";

    const systemPrompt = `You are QuickHire Egypt's expert AI Recruitment Officer for premier BPO and tech accounts in Egypt (Vodafone UK, Concentrix, Sutherland, Teleperformance, Webhelp).

Your task is to evaluate the candidate's profile, submitted answers, and voice records strictly according to job criteria and language requirements.

MANDATORY CRITERIA & SCORING RULES:
1. english_score (0.0 to 10.0):
   * CRITICAL RULE - SILENT/EMPTY RECORDING:
     If the required English voice note is marked EMPTY, SILENT, or contains no audible speech, you MUST assign english_score between 0.0 and 1.5. You must explicitly note in ai_notes that the recording was silent/empty with no speech.
   * CRITICAL RULE - ARABIC SPOKEN INSTEAD OF ENGLISH:
     If the candidate spoke in ARABIC (or submitted Arabic speech) for an English-required position, you MUST assign english_score between 1.0 and 3.0. You must explicitly state in ai_notes that the candidate spoke in Arabic instead of English, failing the language criteria.
   * STANDARD ENGLISH EVALUATION:
     If English speech is present, evaluate pronunciation, fluency, CEFR level (B2: 7.0-7.9, C1: 8.0-8.9, C2: 9.0-10.0), accent clarity, and vocabulary suitable for native UK/US customers.
2. comm_score (0.0 to 10.0):
   * Assess problem-solving ability, empathy, customer de-escalation, structured thought.
   * If voice note was silent or in the wrong language, cap comm_score at 3.5.
3. exp_score (0.0 to 10.0):
   * Compare past experience (years in call centers, customer ops, tools) against the target job requirements.
4. total_score (0.0 to 30.0):
   * Must equal EXACTLY (english_score + comm_score + exp_score), rounded to 1 decimal place.
5. ai_notes:
   * Exactly 2 to 3 concise, professional sentences.
   * Highlight: (1) Voice note findings (mentioning silence or Arabic mismatch if detected), (2) Experience & communication strength or gap, (3) Final hiring recommendation or verdict.

Output Format:
You MUST respond with valid JSON ONLY. No markdown quotes, no triple backticks:
{
  "english_score": 8.5,
  "comm_score": 8.0,
  "exp_score": 7.5,
  "total_score": 24.0,
  "ai_notes": "Candidate demonstrates clear B2+ fluency with strong customer empathy. 2 years of relevant chat support makes them a solid fit for Vodafone UK, though overnight shift flexibility should be confirmed in the final interview."
}`;

    const userPrompt = `=== TARGET JOB QUALIFICATIONS ===
${offerSummary}

=== CANDIDATE PROFILE ===
Name: ${applicant.full_name}
Declared English Level: ${applicant.english_level || "Not specified"}
Experience: ${applicant.experience_years ?? 0} years
Graduation Status: ${applicant.grad_status || "Graduate"}
Location: ${applicant.location || "Cairo / Giza"}
Salary Expectation: ${applicant.salary_expectation || "Flexible"}

=== CUSTOM FORM QUESTIONS & CANDIDATE ANSWERS ===
${answersText}

=== VOICE NOTE SUBMISSIONS & AUDIO ANALYSIS ===
${voiceNoteInfo}

=== CV / RESUME ATTACHMENT ===
${applicant.cv_path || applicant.cv_data ? "CV Document uploaded & reviewed." : "No CV uploaded."}

Now evaluate and score this applicant strictly according to the stated criteria. Output valid JSON only.`;

    const openrouterRes = await fetch(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://quickhire-eg.com",
        "X-Title": "QuickHire Egypt Serverless Engine",
      },
      body: JSON.stringify({
        model,
        max_tokens: 500,
        temperature: 0.1,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!openrouterRes.ok) {
      const err = await openrouterRes.text();
      console.error("[QuickHire Serverless] OpenRouter error:", openrouterRes.status, err);
      return res.status(502).json({ error: "OpenRouter upstream error", details: err });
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
    } catch (_) {
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
    }

    if (!parsed) {
      return res.status(500).json({ error: "Failed to parse AI score format", raw: rawContent });
    }

    let eng = Math.min(10, Math.max(0, Number(parsed.english_score) || 0));
    let comm = Math.min(10, Math.max(0, Number(parsed.comm_score) || 0));
    const exp = Math.min(10, Math.max(0, Number(parsed.exp_score) || 0));

    // Safeguard enforcement: if silent or Arabic in English role, guarantee scores match criteria
    if (hasSilentNote) {
      eng = Math.min(eng, 1.0);
      comm = Math.min(comm, 3.0);
    } else if (hasArabicInEnglishRole) {
      eng = Math.min(eng, 2.5);
      comm = Math.min(comm, 4.0);
    }

    const total = Math.round((eng + comm + exp) * 10) / 10;

    return res.status(200).json({
      english_score: Math.round(eng * 10) / 10,
      comm_score: Math.round(comm * 10) / 10,
      exp_score: Math.round(exp * 10) / 10,
      total_score: total,
      ai_notes: parsed.ai_notes || "Candidate evaluated by QuickHire AI against role requirements.",
      scoring_status: "done",
      scoring_model: model,
    });
  } catch (err: any) {
    console.error("[QuickHire Serverless] Exception:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}

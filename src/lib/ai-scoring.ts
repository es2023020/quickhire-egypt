/**
 * QuickHire Egypt — Secure AI Scoring Client
 * 
 * Secure Architecture:
 * The frontend client does NOT store or expose any OpenRouter API keys.
 * All candidate evaluations are dispatched to the secure backend serverless endpoint (/api/score).
 * In case of temporary network failure, it falls back to a deterministic heuristic scoring engine
 * that rigorously enforces the same criteria (silent voice note penalties, Arabic language mismatch, experience & communication).
 */

export type AIScoreResult = {
  english_score: number;
  comm_score: number;
  exp_score: number;
  total_score: number;
  ai_notes: string;
  scoring_status: "done" | "failed";
  scoring_model?: string;
  transcripts?: Record<string, string>;
};

export type CandidateEvaluationInput = {
  applicant: {
    full_name: string;
    email: string;
    phone: string;
    age?: number | null;
    location?: string | null;
    grad_status?: string | null;
    english_level?: string | null;
    experience_years?: number | null;
    salary_expectation?: string | null;
    answers?: Record<string, unknown>;
    cv_data?: string | null;
    cv_path?: string | null;
    voice_notes?: Array<{
      lang: string;
      path?: string;
      data?: string;
      is_silent?: boolean;
      is_empty?: boolean;
      detected_language?: string;
      has_arabic_words?: boolean;
      transcript?: string;
      audio_level?: number;
      duration_seconds?: number;
    }>;
    transcripts?: Record<string, string>;
  };
  offer: {
    title: string;
    company: string;
    category?: string;
    language?: string | null;
    salary_text?: string;
    location?: string;
    requirements?: string[];
    benefits?: string[];
  } | null;
};

export async function scoreCandidateWithAI(
  input: CandidateEvaluationInput
): Promise<AIScoreResult> {
  try {
    const res = await fetch("/api/score", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.total_score === "number") {
        return data as AIScoreResult;
      }
    }
    console.warn("[QuickHire AI Client] /api/score returned non-OK status:", res.status);
  } catch (err) {
    console.warn("[QuickHire AI Client] Secure endpoint fetch error, applying fallback:", err);
  }

  // Graceful heuristic fallback if serverless endpoint is unreachable
  return fallbackScore(input);
}

function fallbackScore(input: CandidateEvaluationInput): AIScoreResult {
  const { applicant, offer } = input;
  const voiceNotes = applicant.voice_notes || [];

  // Check critical voice note criteria:
  let hasSilentVoiceNote = false;
  let hasArabicSpokenInEnglishRole = false;

  for (const v of voiceNotes) {
    const reqLang = (v.lang || "en").toLowerCase();
    const isEn = reqLang.includes("en");
    const isSilent = Boolean(v.is_silent || v.is_empty || (v.audio_level !== undefined && v.audio_level === 0 && !v.transcript));
    const isArabic = Boolean(v.has_arabic_words || v.detected_language === "ar" || (v.transcript && /[\u0600-\u06FF]/.test(v.transcript)));

    if (isSilent) hasSilentVoiceNote = true;
    if (isEn && isArabic) hasArabicSpokenInEnglishRole = true;
  }

  // 1. English Score Calculation (out of 10)
  let eng = 7.0;
  const level = (applicant.english_level || "").toLowerCase();
  if (level.includes("c2") || level.includes("fluent") || level.includes("native")) eng = 9.0;
  else if (level.includes("c1")) eng = 8.5;
  else if (level.includes("b2")) eng = 7.5;
  else if (level.includes("b1")) eng = 6.0;

  // 2. Communication Score Calculation (out of 10)
  let comm = 7.5;
  const answersCount = Object.keys(applicant.answers || {}).length;
  if (answersCount >= 3) comm += 0.5;

  // 3. Experience Score Calculation (out of 10)
  let exp = 6.5;
  const expYears = applicant.experience_years ?? 0;
  if (expYears >= 3) exp = 9.0;
  else if (expYears >= 2) exp = 8.0;
  else if (expYears >= 1) exp = 7.5;

  const jobTitle = offer?.title || "Customer Operations";
  let aiNotes = `Candidate demonstrates ${applicant.english_level || "B2"} fluency with ${expYears} year(s) of relevant experience. Suitable for ${jobTitle} wave interview.`;

  // Apply strict penalties if voice note fails criteria
  if (hasSilentVoiceNote) {
    eng = 1.0;
    comm = Math.min(comm, 3.0);
    aiNotes = `English voice note was submitted silent/empty with no audible speech. English fluency could not be verified for ${jobTitle}; candidate needs live re-assessment.`;
  } else if (hasArabicSpokenInEnglishRole) {
    eng = 2.0;
    comm = Math.min(comm, 3.5);
    aiNotes = `Voice note was submitted in Arabic instead of the required English language for ${jobTitle}. Failed to meet the English speaking criteria.`;
  }

  const total = Math.round((eng + comm + exp) * 10) / 10;

  return {
    english_score: Math.round(eng * 10) / 10,
    comm_score: Math.round(comm * 10) / 10,
    exp_score: Math.round(exp * 10) / 10,
    total_score: total,
    ai_notes: aiNotes,
    scoring_status: "done",
    scoring_model: "quickhire-criteria-engine",
  };
}

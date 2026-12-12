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

export async function scoreCandidateWithAI(input: CandidateEvaluationInput): Promise<AIScoreResult> {
  const response = await fetch("/api/score", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Not scored yet");
  const result: AIScoreResult = await response.json();
  if (result.scoring_status !== "done") throw new Error("Not scored yet");
  return result;
}

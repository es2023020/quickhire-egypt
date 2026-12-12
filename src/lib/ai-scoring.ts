// Client helper for the admin re-score action.
//
// The endpoint is admin-only and takes an application id. It loads the application
// and its role on the server, so the browser cannot choose what gets scored.

import { supabase } from "@/integrations/supabase/client";

export type ApplicationScoringResult = {
  ok: boolean;
  status: "done" | "language_mismatch" | "no_speech" | "error";
  message: string;
  retryable: boolean;
  scores: {
    english_score: number | null;
    comm_score: number | null;
    exp_score: number | null;
    total_score: number | null;
  };
  language: {
    scored: string | null;
    match: boolean | null;
    detected: string | null;
  };
};

export async function requestApplicationScoring(applicationId: string): Promise<ApplicationScoringResult> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) throw new Error("Sign in again to score a candidate.");

  const res = await fetch("/api/score", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ application_id: applicationId }),
  });

  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(result?.error || "Scoring failed.");
  }
  return result as ApplicationScoringResult;
}

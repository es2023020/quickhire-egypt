const notScored = () => ({
  english_score: null,
  comm_score: null,
  exp_score: null,
  total_score: null,
  ai_reason: "Not scored yet",
  ai_notes: "Not scored yet",
  transcripts: {},
  scoring_status: "failed" as const,
});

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
    const { applicant } = body || {};

    if (!applicant) {
      return res.status(400).json({ error: "Missing applicant data." });
    }

    const result = notScored();
    return res.status(200).json(result);
  } catch (err: any) {
    console.error("[QuickHire Serverless] Error:", err);
    return res.status(500).json({ error: err?.message || "Scoring failed." });
  }
}

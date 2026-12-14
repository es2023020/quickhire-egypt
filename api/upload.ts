import { createHmac, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// ─── rate limiting: generated from api/_ratelimit.ts, do not edit here ───
// Shared rate limiting for the public endpoints. This file is prefixed with an
// underscore so Vercel does not deploy it as a function of its own (the project
// is capped at twelve) while apply.ts and upload.ts can still import it.

type SupabaseLike = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
};

type LimitRule = {
  // What is being counted, e.g. "ip" or "phone".
  scope: string;
  // The value counted, e.g. "203.0.113.9" or "+201234567890".
  value: string;
  // Requests allowed inside one window.
  limit: number;
  // Window length in seconds. Fixed windows: a burst that straddles a boundary
  // can spend two windows' worth, which is why the limits are set with headroom.
  windowSeconds: number;
};

type LimitDecision = { ok: true } | { ok: false; retryAfter: number; message: string };

const TOO_MANY_APPLICATIONS =
  "Too many applications have come from this connection in a short time. Please wait about {minutes} and try again.";
const TOO_MANY_UPLOADS =
  "Too many uploads have come from this connection in a short time. Please wait about {minutes} and try again.";

function describe(seconds: number): string {
  if (seconds <= 90) return "a minute";
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "an hour" : `${hours} hours`;
}

// Vercel puts the real client first in x-forwarded-for. Behind a proxy chain the
// left-most entry is the caller; the rest are hops.
function clientIp(req: any): string {
  const forwarded = String(req?.headers?.["x-forwarded-for"] || "").split(",")[0].trim();
  const candidates = [
    forwarded,
    String(req?.headers?.["cf-connecting-ip"] || "").trim(),
    String(req?.headers?.["x-real-ip"] || "").trim(),
    String(req?.socket?.remoteAddress || "").trim(),
  ];
  for (const value of candidates) {
    if (value) return value.replace(/^::ffff:/, "");
  }
  return "unknown";
}

// Applies every rule. The first rule that is over its limit decides the answer,
// and every counter still moves so one noisy client cannot keep resetting.
async function enforceRateLimits(
  supabase: SupabaseLike,
  rules: LimitRule[],
  messageTemplate: string = TOO_MANY_APPLICATIONS
): Promise<LimitDecision> {
  let blocked: { retryAfter: number } | null = null;

  for (const rule of rules) {
    if (!rule.value || rule.value === "unknown") continue;
    const key = `${rule.scope}:${rule.value}`;
    let data: unknown = null;
    let error: { message?: string } | null = null;
    try {
      ({ data, error } = await supabase.rpc("bump_rate_limit", {
        p_key: key,
        p_window_seconds: rule.windowSeconds,
        p_limit: rule.limit,
      }));
    } catch (thrown) {
      error = { message: thrown instanceof Error ? thrown.message : String(thrown) };
    }
    // Never block a real applicant because the limiter itself is unavailable.
    if (error) {
      console.error("[QuickHire] rate limit check failed:", error.message || error);
      continue;
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (row && row.allowed === false) {
      const retryAfter = Math.max(1, Number(row.retry_after) || 60);
      if (!blocked || retryAfter > blocked.retryAfter) blocked = { retryAfter };
    }
  }

  if (!blocked) return { ok: true };
  return {
    ok: false,
    retryAfter: blocked.retryAfter,
    message: messageTemplate.replace("{minutes}", describe(blocked.retryAfter)),
  };
}

function sendRateLimited(res: any, decision: { retryAfter: number; message: string }) {
  res.setHeader("Retry-After", String(decision.retryAfter));
  return res.status(429).json({
    error: decision.message,
    retry_after_seconds: decision.retryAfter,
  });
}

// The rules the public endpoints use. Per-IP numbers are deliberately loose:
// a family on one connection or an office behind one NAT shares an address, and
// locking them out of a job application is worse than one slow script.
const APPLY_RULES = (ip: string, phone: string): LimitRule[] => [
  { scope: "apply-ip-hour", value: ip, limit: 20, windowSeconds: 3600 },
  { scope: "apply-ip-day", value: ip, limit: 60, windowSeconds: 86400 },
  { scope: "apply-phone-hour", value: phone, limit: 4, windowSeconds: 3600 },
  { scope: "apply-phone-day", value: phone, limit: 10, windowSeconds: 86400 },
];

const UPLOAD_RULES = (ip: string): LimitRule[] => [
  { scope: "upload-ip-hour", value: ip, limit: 80, windowSeconds: 3600 },
  { scope: "upload-ip-day", value: ip, limit: 300, windowSeconds: 86400 },
];

const UPLOAD_MESSAGE = TOO_MANY_UPLOADS;

const TOO_MANY_LOOKUPS =
  "Too many lookups have come from this connection in a short time. Please wait about {minutes} and try again.";

// Tracking is a read, so the budget is looser than applying, but a phone number
// is still one person: nobody needs to look up their own status fifty times an hour.
const TRACK_RULES = (ip: string, phone: string): LimitRule[] => [
  { scope: "track-ip-hour", value: ip, limit: 60, windowSeconds: 3600 },
  { scope: "track-ip-day", value: ip, limit: 300, windowSeconds: 86400 },
  { scope: "track-phone-hour", value: phone, limit: 30, windowSeconds: 3600 },
  { scope: "track-phone-day", value: phone, limit: 80, windowSeconds: 86400 },
];

const TRACK_MESSAGE = TOO_MANY_LOOKUPS;
// ─── end rate limiting ───

export const config = {
  runtime: "nodejs",
  api: {
    bodyParser: {
      sizeLimit: "25mb",
    },
  },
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

const voiceReceipt = (path: string) => createHmac("sha256", SUPABASE_SERVICE_ROLE_KEY)
  .update(`quickhire:voice-upload:v1:${path}`).digest("hex");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  // CORS configuration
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
    console.error("[QuickHire Storage] SUPABASE_SERVICE_ROLE_KEY is not set on the server.");
    return res.status(500).json({ error: "Server storage configuration missing." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { bucket, fileName, fileData, candidateId, contentType } = body || {};

    // Flood guard before the bytes are decoded or stored. Uploads are the most
    // expensive public call in the product, so the per-connection budget is the
    // first thing an automated flood would have to spend.
    {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
      const limit = await enforceRateLimits(supabase, UPLOAD_RULES(clientIp(req)), UPLOAD_MESSAGE);
      if (!limit.ok) {
        console.warn("[QuickHire Storage] rate limited", { ip: clientIp(req), retryAfter: limit.retryAfter });
        return sendRateLimited(res, limit);
      }
    }

    if (!bucket || !["resumes", "voice-notes"].includes(bucket)) {
      return res.status(400).json({ error: "Invalid bucket. Must be 'resumes' or 'voice-notes'." });
    }

    if (!fileData || typeof fileData !== "string") {
      return res.status(400).json({ error: "Missing or invalid fileData (base64 string required)." });
    }

    // Parse Base64 string
    let mimeType = contentType;
    let base64Content = fileData;

    if (fileData.startsWith("data:")) {
      const match = fileData.match(/^data:([^;]+);base64,(.*)$/);
      if (match) {
        if (!mimeType) mimeType = match[1];
        base64Content = match[2];
      }
    }

    if (!mimeType) {
      mimeType = bucket === "resumes" ? "application/pdf" : "audio/webm";
    }

    // Validate MIME types
    const ALLOWED_RESUME_MIMES = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const ALLOWED_AUDIO_MIMES = [
      "audio/webm",
      "audio/ogg",
      "audio/wav",
      "audio/mpeg",
      "audio/mp3",
      "audio/mp4",
      "audio/x-m4a",
      "video/webm",
    ];

    if (bucket === "resumes" && !ALLOWED_RESUME_MIMES.includes(mimeType.toLowerCase())) {
      return res.status(400).json({ error: "Invalid resume format. Only PDF and Word documents are permitted." });
    }

    if (bucket === "voice-notes" && !ALLOWED_AUDIO_MIMES.includes(mimeType.toLowerCase())) {
      return res.status(400).json({ error: "Invalid audio format. Only audio/webm, ogg, wav, or mp3 are permitted." });
    }

    const buffer = Buffer.from(base64Content, "base64");
    if (buffer.length === 0) {
      return res.status(400).json({ error: "Decoded file buffer is empty." });
    }

    // The platform rejects a request body over about 4.5MB before this code runs,
    // and base64 adds a third, so a file over about 3MB never arrives. The limit
    // says 3MB so the message matches what a person can actually send.
    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(413).json({ error: "File size exceeds 3MB limit." });
    }
    // A recording that is a couple of kilobytes cannot hold thirty seconds of
    // speech, whatever its name says.
    if (bucket === "voice-notes" && buffer.length < 8 * 1024) {
      return res.status(400).json({ error: "That file is not a recording we can play. Record again." });
    }

    const safeCandidateId = (candidateId || "anon").replace(/[^a-zA-Z0-9_-]/g, "");
    const cleanFileName = (fileName || (bucket === "resumes" ? "resume.pdf" : "recording.webm"))
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${safeCandidateId}/${randomUUID()}_${cleanFileName}`;

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: uploadData, error: uploadErr } = await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadErr) {
      console.error("[QuickHire Storage Upload Error]:", uploadErr);
      return res.status(500).json({ error: uploadErr.message });
    }

    const publicUrl = bucket === "resumes" ? supabase.storage.from(bucket).getPublicUrl(filePath).data.publicUrl : null;

    return res.status(200).json({
      ok: true,
      bucket,
      path: filePath,
      publicUrl,
      uploadReceipt: bucket === "voice-notes" ? voiceReceipt(filePath) : null,
      size: buffer.length,
      mimeType,
    });
  } catch (err: any) {
    console.error("[QuickHire Storage Exception]:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}

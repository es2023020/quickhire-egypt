// Shared rate limiting for the public endpoints. This file is prefixed with an
// underscore so Vercel does not deploy it as a function of its own (the project
// is capped at twelve) while apply.ts and upload.ts can still import it.

type SupabaseLike = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
};

export type LimitRule = {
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

export type LimitDecision = { ok: true } | { ok: false; retryAfter: number; message: string };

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
export function clientIp(req: any): string {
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
export async function enforceRateLimits(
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

export function sendRateLimited(res: any, decision: { retryAfter: number; message: string }) {
  res.setHeader("Retry-After", String(decision.retryAfter));
  return res.status(429).json({
    error: decision.message,
    retry_after_seconds: decision.retryAfter,
  });
}

// The rules the public endpoints use. Per-IP numbers are deliberately loose:
// a family on one connection or an office behind one NAT shares an address, and
// locking them out of a job application is worse than one slow script.
export const APPLY_RULES = (ip: string, phone: string): LimitRule[] => [
  { scope: "apply-ip-hour", value: ip, limit: 20, windowSeconds: 3600 },
  { scope: "apply-ip-day", value: ip, limit: 60, windowSeconds: 86400 },
  { scope: "apply-phone-hour", value: phone, limit: 4, windowSeconds: 3600 },
  { scope: "apply-phone-day", value: phone, limit: 10, windowSeconds: 86400 },
];

export const UPLOAD_RULES = (ip: string): LimitRule[] => [
  { scope: "upload-ip-hour", value: ip, limit: 80, windowSeconds: 3600 },
  { scope: "upload-ip-day", value: ip, limit: 300, windowSeconds: 86400 },
];

export const UPLOAD_MESSAGE = TOO_MANY_UPLOADS;

const TOO_MANY_LOOKUPS =
  "Too many lookups have come from this connection in a short time. Please wait about {minutes} and try again.";

// Tracking is a read, so the budget is looser than applying, but a phone number
// is still one person: nobody needs to look up their own status fifty times an hour.
export const TRACK_RULES = (ip: string, phone: string): LimitRule[] => [
  { scope: "track-ip-hour", value: ip, limit: 60, windowSeconds: 3600 },
  { scope: "track-ip-day", value: ip, limit: 300, windowSeconds: 86400 },
  { scope: "track-phone-hour", value: phone, limit: 30, windowSeconds: 3600 },
  { scope: "track-phone-day", value: phone, limit: 80, windowSeconds: 86400 },
];

export const TRACK_MESSAGE = TOO_MANY_LOOKUPS;

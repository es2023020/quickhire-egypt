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
};

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

// Same rule as the apply form (src/lib/phone.ts): a candidate can type either
// the leading-zero or the +20 form and still find their application.
// This file is bundled on its own by the platform, so it cannot import from
// src/. The number rule is copied verbatim from src/lib/phone.ts and checked
// against it by scripts/check-phone-parity.mjs. Edit the canonical file first,
// then copy the functions here unchanged.
type EgyptMobile =
  | { ok: true; e164: string; national: string; local: string }
  | { ok: false; reason: string };

function toLatinDigits(value: string): string {
  // Egyptian keyboards type ٠١٢٣٤٥٦٧٨٩ as often as 0123456789. A number is a
  // number, so the two are folded together before anything is parsed.
  return (value || "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function normalizeEgyptMobile(raw: string | null | undefined): EgyptMobile {
  const trimmed = toLatinDigits(raw ?? "").trim();
  if (!trimmed) return { ok: false, reason: "Enter your WhatsApp number." };

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return { ok: false, reason: "Enter your WhatsApp number." };

  // 0020… and 20… are the same number as 0… for a national mobile.
  let local = digits;
  if (local.startsWith("0020")) local = "0" + local.slice(4);
  else if (local.startsWith("20") && local.length > 11) local = "0" + local.slice(2);
  else if (local.length === 10 && local.startsWith("1")) local = "0" + local;

  if (!/^01[0125]\d{8}$/.test(local)) {
    return {
      ok: false,
      reason: "Enter an Egyptian mobile number: 11 digits starting 010, 011, 012 or 015.",
    };
  }

  const national = local.slice(1);
  return { ok: true, e164: `+20${national}`, national, local };
}

function egyptMobileLookupForms(raw: string | null | undefined): string[] {
  const parsed = normalizeEgyptMobile(raw);
  if (!parsed.ok) return [];
  return [parsed.e164, parsed.local, parsed.national, `0020${parsed.national}`, `20${parsed.national}`];
}


function phoneVariants(raw: unknown): string[] {
  return typeof raw === "string" ? egyptMobileLookupForms(raw) : [];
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

  res.setHeader("Cache-Control", "private, no-store");
  if (!SUPABASE_SERVICE_KEY) return res.status(503).json({ error: "Tracking temporarily unavailable." });
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false },
  });

  // ── GET: Track Candidate Application Status & Gate Pass ──
  if (req.method === "GET") {
    const phones = phoneVariants(req.query?.q);
    if (!phones.length) {
      const parsed = normalizeEgyptMobile(typeof req.query?.q === "string" ? req.query.q : "");
      return res.status(400).json({
        error: parsed.ok ? "Enter your full Egyptian mobile number." : parsed.reason,
      });
    }

    const callerIp = clientIp(req);
    const limit = await enforceRateLimits(supabase, TRACK_RULES(callerIp, phones[0]), TRACK_MESSAGE);
    if (!limit.ok) {
      console.warn("[QuickHire Track] rate limited", { ip: callerIp, retryAfter: limit.retryAfter });
      return sendRateLimited(res, limit);
    }

    // A phone number alone proves nothing: it is public, shared inside families,
    // and typed into forms everywhere. It is enough to say "you applied and you
    // are at this stage". The interview address and the gate pass - the two
    // things that get somebody into a building - need a second factor: the
    // reference the candidate received when they applied.
    const suppliedCode = String(req.query?.code ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");

    const query = supabase
      .from("applications")
      .select(
        `id, full_name, phone, email, status, created_at, english_level,
        interview_date, interview_time, interview_site, interview_address,
        interview_maps_link, interview_bus_point, interview_bus_time,
        interview_attendance, wave_tag, referral_code, pipeline_stage, outcome_code,
        gate_pass_code, candidate_confirmed_at,
        offer:offers(id, title, slug, company, location, salary_text, category)`
      )
      .order("created_at", { ascending: false })
      .limit(20)
      .in("phone", phones);

    const { data: rows, error } = await query;
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // The reference is the last six characters of the application id, which is
    // what the confirmation screen and the confirmation email both show.
    const unlocks = (id: unknown): boolean => {
      if (suppliedCode.length < 6) return false;
      const clean = String(id ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      return clean.length > 0 && (clean === suppliedCode || clean.endsWith(suppliedCode));
    };

    const maskName = (name: unknown): string => {
      const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return "";
      if (parts.length === 1) return parts[0];
      return `${parts[0]} ${parts[1].charAt(0)}.`;
    };

    // Strip raw email/phone from public tracker response
    const applications = (rows ?? []).map((r: any) => ({
      id: r.id,
      full_name: r.full_name,
      status: r.status,
      created_at: r.created_at,
      english_level: r.english_level ?? null,
      interview_date: r.interview_date ?? null,
      interview_time: r.interview_time ?? null,
      interview_site: r.interview_site ?? null,
      interview_address: r.interview_address ?? null,
      interview_maps_link: r.interview_maps_link ?? null,
      interview_bus_point: r.interview_bus_point ?? null,
      interview_bus_time: r.interview_bus_time ?? null,
      interview_attendance: r.interview_attendance ?? null,
      wave_tag: r.wave_tag ?? null,
      referral_code: r.referral_code ?? null,
      pipeline_stage: r.outcome_code === "passed_backup" && r.pipeline_stage === "offer_pending"
        ? (r.interview_date ? "interview_scheduled" : "applied") : r.pipeline_stage || "applied",
      gate_pass_code: r.gate_pass_code ?? null,
      candidate_confirmed_at: r.candidate_confirmed_at ?? null,
      offer: Array.isArray(r.offer) ? r.offer[0] || null : r.offer || null,
      locked: false,
    })).map((row: any) => {
      if (unlocks(row.id)) return row;
      const locked = Boolean(
        row.gate_pass_code || row.interview_address || row.interview_maps_link ||
        row.interview_bus_point || row.interview_bus_time
      );
      return {
        ...row,
        full_name: maskName(row.full_name),
        interview_address: null,
        interview_maps_link: null,
        interview_bus_point: null,
        interview_bus_time: null,
        gate_pass_code: null,
        referral_code: null,
        locked,
      };
    });

    return res.status(200).json({
      ok: true,
      applications,
      requires_code: applications.some((row: any) => row.locked),
    });
  }

  // ── POST: Candidate 1-Tap Gate-Pass Confirmation / Reschedule ──
  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { id, query, action } = body || {};
      if (!id || !query || !["confirm", "reschedule", "accept_offer", "decline_offer"].includes(action)) {
        return res.status(400).json({ error: "Invalid confirmation request." });
      }

      const { data: row, error: fetchErr } = await supabase
        .from("applications")
        .select("id, phone, email, status, outcome_code, pipeline_stage")
        .eq("id", id)
        .maybeSingle();

      if (fetchErr || !row) {
        return res.status(404).json({ error: "Application not found." });
      }

      const matches = phoneVariants(query).some((phone) => phoneVariants(row.phone).includes(phone));

      if (!matches) {
        return res.status(403).json({ error: "Verification mismatch." });
      }

      const now = new Date().toISOString();

      if (action === "accept_offer" || action === "decline_offer") {
        const offerOut = row.pipeline_stage === "offer_extended" || row.outcome_code === "passed_offer";
        if (!offerOut) {
          return res.status(409).json({ error: "There is no open offer on this application." });
        }
        const offerPatch =
          action === "accept_offer"
            ? { status: "hired", pipeline_stage: "accepted", candidate_confirmed_at: now, updated_at: now }
            : { status: "rejected", pipeline_stage: "offer_declined", updated_at: now };

        const { error: offerErr } = await supabase.from("applications").update(offerPatch).eq("id", id);
        if (offerErr) {
          return res.status(500).json({ error: offerErr.message });
        }
        return res.status(200).json({
          ok: true,
          status: offerPatch.status,
          pipeline_stage: offerPatch.pipeline_stage,
          offer_decision: action === "accept_offer" ? "accepted" : "declined",
        });
      }

      const patch =
        action === "confirm"
          ? { interview_attendance: "confirmed", candidate_confirmed_at: now, updated_at: now }
          : { interview_attendance: "reschedule_requested", updated_at: now };

      const { error: updErr } = await supabase.from("applications").update(patch).eq("id", id);
      if (updErr) {
        return res.status(500).json({ error: updErr.message });
      }

      return res.status(200).json({
        ok: true,
        interview_attendance: patch.interview_attendance,
        candidate_confirmed_at: action === "confirm" ? now : null,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Failed to update gate pass." });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { TRACK_MESSAGE, TRACK_RULES, clientIp, enforceRateLimits, sendRateLimited } from "./_ratelimit";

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

function normalizeEgyptMobile(raw: string | null | undefined): EgyptMobile {
  const trimmed = (raw ?? "").trim();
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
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

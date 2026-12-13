import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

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

function phoneVariants(raw: unknown): string[] {
  if (typeof raw !== "string" || !/^\+?[0-9 ()-]+$/.test(raw.trim())) return [];
  const digits = raw.replace(/\D/g, "");
  const local = digits.replace(/^(?:0020|20)(?=1[0125]\d{8}$)/, "0");
  if (!/^01[0125]\d{8}$/.test(local)) return [];
  const national = local.slice(1);
  return [local, `+20${national}`, `20${national}`, `0020${national}`];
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
    if (!phones.length) return res.status(400).json({ error: "Enter your full Egyptian mobile number." });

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
    }));

    return res.status(200).json({ ok: true, applications });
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

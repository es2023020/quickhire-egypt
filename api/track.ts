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

function normalizePhone(raw: string): string {
  const digits = (raw || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0020")) return "0" + digits.slice(4);
  if (digits.startsWith("20")) return "0" + digits.slice(2);
  return digits;
}

// Same algorithm as src/lib/candidate-access.ts. Kept inline because this
// serverless function cannot rely on files outside api/ being bundled.
function generateCandidateAccessCode(candidateId: string): string {
  if (!candidateId) return "QH-1001";
  let hash = 0;
  for (let i = 0; i < candidateId.length; i++) {
    hash = (hash << 5) - hash + candidateId.charCodeAt(i);
    hash |= 0;
  }
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  let temp = Math.abs(hash);
  for (let i = 0; i < 4; i++) {
    code += chars[temp % chars.length];
    temp = Math.floor(temp / chars.length);
  }
  return `QH-${code}`;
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

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false },
  });

  // ── GET: Track Candidate Application Status & Gate Pass ──
  if (req.method === "GET") {
    const q = ((req.query?.q as string) || "").trim();
    if (q.length < 4) {
      return res.status(400).json({ error: "Enter at least 4 characters (phone or email)." });
    }

    const cleanPhone = normalizePhone(q);
    const cleanEmail = q.toLowerCase();

    let query = supabase
      .from("applications")
      .select(
        `id, full_name, phone, email, status, created_at, english_level,
        interview_date, interview_time, interview_site, interview_address,
        interview_maps_link, interview_bus_point, interview_bus_time,
        interview_attendance, wave_tag, referral_code, pipeline_stage,
        gate_pass_code, candidate_confirmed_at,
        offer:offers(id, title, slug, company, location, salary_text, category)`
      )
      .order("created_at", { ascending: false })
      .limit(20);

    if (q.includes("@")) {
      query = query.ilike("email", cleanEmail);
    } else if (cleanPhone.length >= 4) {
      query = query.ilike("phone", `%${cleanPhone.slice(-8)}%`);
    } else {
      query = query.eq("id", q);
    }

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
      pipeline_stage: r.pipeline_stage || "applied",
      gate_pass_code: r.gate_pass_code || generateCandidateAccessCode(String(r.id)),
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
      if (!id || !query || !["confirm", "reschedule"].includes(action)) {
        return res.status(400).json({ error: "Invalid confirmation request." });
      }

      const { data: row, error: fetchErr } = await supabase
        .from("applications")
        .select("id, phone, email")
        .eq("id", id)
        .maybeSingle();

      if (fetchErr || !row) {
        return res.status(404).json({ error: "Application not found." });
      }

      const qPhone = normalizePhone(query);
      const rPhone = normalizePhone(row.phone || "");
      const matches =
        (row.email && row.email.toLowerCase() === query.trim().toLowerCase()) ||
        (qPhone.length >= 6 && rPhone.endsWith(qPhone.slice(-8)));

      if (!matches) {
        return res.status(403).json({ error: "Verification mismatch." });
      }

      const now = new Date().toISOString();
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

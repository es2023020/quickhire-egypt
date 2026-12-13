import { createClient } from "@supabase/supabase-js";

// CVs live in the private "resumes" bucket, so every read is a short-lived
// signed URL minted with the service role. cv_path holds either a legacy public
// URL or a bare object key; both resolve to the same storage key.
const RESUME_BUCKET = "resumes";
const RESUME_PUBLIC_MARK = `/storage/v1/object/public/${RESUME_BUCKET}/`;

function resumeObjectKey(cvPath: unknown): string {
  const raw = typeof cvPath === "string" ? cvPath.trim() : "";
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) {
    const at = raw.indexOf(RESUME_PUBLIC_MARK);
    if (at === -1) return "";
    const tail = raw.slice(at + RESUME_PUBLIC_MARK.length).split("?")[0].split("#")[0];
    try {
      return decodeURIComponent(tail);
    } catch {
      return tail;
    }
  }
  return raw;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function signCvUrl(supabase: any, cvPath: unknown, expiresIn = 600): Promise<string | null> {
  const key = resumeObjectKey(cvPath);
  if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) return null;
  try {
    const { data } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(key, expiresIn);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}

export const config = {
  runtime: "nodejs",
};

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

// Only sign object keys already attached to an authorized candidate record.
async function signVoiceNotes(supabase: any, notes: any) {
  if (!Array.isArray(notes)) return [];
  return Promise.all(notes.map(async (note) => {
    if (!note || typeof note !== "object") return { path: null };
    const stored = typeof note.path === "string" ? note.path : "";
    let key = "";
    if (stored.startsWith("voice-notes:")) key = stored.slice("voice-notes:".length);
    else {
      try {
        const url = new URL(stored);
        const prefix = "/storage/v1/object/public/voice-notes/";
        if (url.origin === new URL(SUPABASE_URL).origin && url.pathname.startsWith(prefix)) {
          key = decodeURIComponent(url.pathname.slice(prefix.length));
        }
      } catch { /* legacy inline recording */ }
    }
    if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) {
      return { ...note, path: null };
    }
    const { data } = await supabase.storage.from("voice-notes").createSignedUrl(key, 600);
    return { ...note, path: data?.signedUrl ?? null };
  }));
}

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

  if (!SUPABASE_KEY) return res.status(503).json({ error: "Wave service unavailable." });
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  res.setHeader("Cache-Control", "private, no-store");
  const auth = String(req.headers?.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return res.status(401).json({ error: "Admin sign-in required." });
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return res.status(401).json({ error: "Admin sign-in required." });
  if (user.app_metadata?.role !== "admin") return res.status(403).json({ error: "Admin sign-in required." });

  if (req.method === "GET") {
    try {
      if (req.query?.candidate_id !== undefined) {
        const id = req.query.candidate_id;
        if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
          return res.status(400).json({ error: "Invalid candidate ID." });
        }
        const { data, error } = await supabase.from("applications").select("voice_notes, cv_path").eq("id", id).maybeSingle();
        if (error) return res.status(503).json({ error: "Recording temporarily unavailable." });
        if (!data) return res.status(404).json({ error: "Candidate not found." });
        const notes = await signVoiceNotes(supabase, data.voice_notes);
        const cvUrl = await signCvUrl(supabase, (data as { cv_path?: string | null }).cv_path);
        return res.status(200).json({ urls: notes.map((note) => note.path), cvUrl });
      }
      const tag = typeof req.query?.tag === "string" ? req.query.tag.trim() : "";

      // Collect all available wave tags
      const { data: waveRows } = await supabase
        .from("applications")
        .select("wave_tag")
        .not("wave_tag", "is", null);

      const waveSet = new Set<string>();
      (waveRows ?? []).forEach((r: { wave_tag: string | null }) => {
        if (r.wave_tag) waveSet.add(r.wave_tag);
      });
      const allAvailableWaves = Array.from(waveSet).sort();

      let query = supabase
        .from("applications")
        .select(
          `id, full_name, email, phone, status, created_at, english_level,
          scoring_status, english_score, comm_score, exp_score, total_score, ai_notes,
          age, location, grad_status, experience_years, salary_expectation,
          cv_path, cv_data, voice_notes, transcripts,
          interview_date, interview_time, interview_site, interview_address,
          interview_maps_link, interview_bus_point, interview_bus_time,
          interview_attendance, interview_notes, wave_tag, outcome_code, outcome_notes,
          pipeline_stage, referral_code, referred_by, answers, gate_pass_code, checked_in_at,
          offer:offers(id, title, slug, company, location, salary_text, category)`
        );

      if (tag.toLowerCase() === "all" || !tag) {
        query = query.or("wave_tag.not.is.null,interview_date.not.is.null");
      } else {
        query = query.ilike("wave_tag", `%${tag}%`);
      }

      const { data: rows, error } = await query.order("created_at", { ascending: false });

      if (error) {
        console.error("[QuickHire Wave API] Supabase query error:", error);
        return res.status(503).json({ error: "Wave roster temporarily unavailable." });
      }

      const matched = rows ?? [];

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const candidates = await Promise.all(matched.map(async (r: any) => ({
        ...r,
        voice_notes: await signVoiceNotes(supabase, r.voice_notes),
        cv_path: await signCvUrl(supabase, r.cv_path),
        answers: r.answers || {},
        offer: Array.isArray(r.offer) ? r.offer[0] || null : r.offer || null,
      })));

      let confirmedCount = 0;
      let attendedCount = 0;
      let passedCount = 0;
      let noShowCount = 0;
      let siteName: string | null = null;
      let siteAddress: string | null = null;
      let mapsLink: string | null = null;
      let companyName: string | null = null;
      let interviewDate: string | null = null;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      candidates.forEach((c: any) => {
        if (c.interview_attendance === "confirmed") confirmedCount++;
        if (c.interview_attendance === "attended") attendedCount++;
        if (c.interview_attendance === "no_show" || c.outcome_code === "no_show") noShowCount++;
        if (c.status === "hired" || c.outcome_code?.startsWith("passed")) passedCount++;

        if (!siteName && c.interview_site) siteName = c.interview_site;
        if (!siteAddress && c.interview_address) siteAddress = c.interview_address;
        if (!mapsLink && c.interview_maps_link) mapsLink = c.interview_maps_link;
        if (!companyName && c.offer?.company) companyName = c.offer.company;
        if (!interviewDate && c.interview_date) interviewDate = c.interview_date;
      });

      return res.status(200).json({
        ok: true,
        waveTag: tag || "Active Waves",
        totalCandidates: candidates.length,
        confirmedCount,
        attendedCount,
        passedCount,
        noShowCount,
        siteName,
        siteAddress,
        mapsLink,
        companyName: companyName || "Partner Client",
        interviewDate,
        candidates,
        allAvailableWaves,
      });
    } catch (err: any) {
      console.error("[QuickHire Wave API] GET Exception:", err);
      return res.status(500).json({ error: err.message || "Failed to load wave roster" });
    }
  }

  // ── POST: Update Candidate in Wave ──
  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { id, attendance, outcome_code, outcome_notes, status } = body || {};

      if (!id) {
        return res.status(400).json({ error: "Missing candidate id" });
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const patch: Record<string, any> = { updated_at: new Date().toISOString() };
      if (attendance !== undefined) patch.interview_attendance = attendance;
      if (outcome_code !== undefined) {
        patch.outcome_code = outcome_code;
        if (outcome_code === "passed_offer" || outcome_code === "passed_alt_account") {
          patch.status = "hired";
          patch.pipeline_stage = "accepted";
        } else if (outcome_code === "passed_backup") {
          patch.status = "shortlisted";
        } else if (outcome_code === "rejected_client" || outcome_code === "no_show") {
          patch.status = "rejected";
          patch.pipeline_stage = "interview_done";
        }
      }
      if (status !== undefined) patch.status = status;
      if (outcome_notes !== undefined) patch.outcome_notes = outcome_notes;

      const { data: updated, error } = await supabase
        .from("applications")
        .update(patch)
        .eq("id", id)
        .select(
          `id, full_name, email, phone, status, created_at, english_level,
          interview_date, interview_time, interview_site, interview_address,
          interview_maps_link, interview_bus_point, interview_bus_time,
          interview_attendance, interview_notes, wave_tag, outcome_code, outcome_notes,
          pipeline_stage, referral_code, referred_by,
          offer:offers(id, title, slug, company, location, salary_text, category)`
        )
        .maybeSingle();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json({ ok: true, applicant: updated });
    } catch (err: any) {
      console.error("[QuickHire Wave API] POST Exception:", err);
      return res.status(500).json({ error: err.message || "Failed to update wave applicant" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

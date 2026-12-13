import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// CVs live in the private "resumes" bucket, so the dossier hands out a
// short-lived signed URL. cv_path holds a legacy public URL or a bare key.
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
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";

function getSupabase() {
  return createClient(SUPABASE_URL, supabaseKey, {
    auth: {
      persistSession: false,
    },
  });
}

// Only sign object keys already attached to an authorized candidate record.
async function signVoiceNotes(supabase: any, candidateId: string, notes: any) {
  if (!Array.isArray(notes)) return [];
  return Promise.all(notes.map(async (note) => {
    const stored = typeof note.path === "string" ? note.path : "";
    let key = "";
    if (stored.startsWith("voice-notes:")) key = stored.slice("voice-notes:".length);
    if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) {
      return { lang: note.lang, path: null };
    }
    const expected = createHmac("sha256", supabaseKey)
      .update(JSON.stringify(["quickhire:stored-voice:v1", candidateId, key])).digest("hex");
    if (typeof note.storageProof !== "string" || !/^[a-f0-9]{64}$/.test(note.storageProof) ||
        !timingSafeEqual(Buffer.from(expected), Buffer.from(note.storageProof))) return { lang: note.lang, path: null };
    const { data } = await supabase.storage.from("voice-notes").createSignedUrl(key, 600);
    return { lang: note.lang, path: data?.signedUrl ?? null };
  }));
}

function validCode(stored: unknown, supplied: unknown): boolean {
  if (typeof stored !== "string" || typeof supplied !== "string") return false;
  const expected = stored.trim().toUpperCase();
  const given = supplied.trim().toUpperCase();
  if (!/^QH-[0-9A-F]{32}$/.test(expected) || !/^QH-[0-9A-F]{32}$/.test(given)) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  res.setHeader("Cache-Control", "private, no-store");
  if (!supabaseKey) return res.status(503).json({ error: "Dossier unavailable." });
  const supabase = getSupabase();

  // 1. GET: Fetch candidate dossier for company HR
  if (req.method === "GET") {
    const id = (req.query?.id as string) || "";
    const code = (req.query?.code as string) || "";

    if (!id) {
      return res.status(400).json({ error: "Missing candidate ID." });
    }

    try {
      const { data: row, error } = await supabase
        .from("applications")
        .select(`
          *,
          offer:offers(
            id, title, slug, company, category, language,
            salary_text, location, requirements, benefits,
            hr_phone, form_schema
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) return res.status(503).json({ error: "Dossier temporarily unavailable." });
      if (!validCode(row?.dossier_access_code, code)) {
        return res.status(403).json({ error: "Incorrect or expired access code." });
      }
      const { dossier_access_code: _code, ...candidate } = row;
      candidate.voice_notes = await signVoiceNotes(supabase, row.id, candidate.voice_notes);
      if (candidate.cv_path) {
        candidate.cv_path = await signCvUrl(supabase, candidate.cv_path);
      }
      return res.status(200).json({ candidate, isValidCode: true });
    } catch (err) {
      console.error("[QuickHire] Candidate API error:", err);
      return res.status(500).json({ error: "Failed to retrieve candidate dossier." });
    }
  }

  // 2. POST: Update candidate status (Offer extended, wave backup, outcome)
  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { id, code, outcome_code, outcome_notes, status, attendance } = body || {};

    if (!id) {
      return res.status(400).json({ error: "Missing candidate ID." });
    }

    const { data: row, error: lookupError } = await supabase.from("applications")
      .select("dossier_access_code").eq("id", id).maybeSingle();
    if (lookupError) return res.status(503).json({ error: "Dossier temporarily unavailable." });
    if (!validCode(row?.dossier_access_code, code)) {
      return res.status(403).json({ error: "Invalid or expired access code." });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (outcome_code !== undefined) {
      patch.outcome_code = outcome_code;
      if (outcome_code === "passed_offer") patch.status = "hired";
      else if (outcome_code === "passed_backup") patch.status = "shortlisted";
      else if (outcome_code?.startsWith("failed_") || outcome_code?.startsWith("cand_")) patch.status = "rejected";
    }
    if (status !== undefined) patch.status = status;
    if (outcome_notes !== undefined) patch.outcome_notes = outcome_notes;
    if (attendance !== undefined) patch.interview_attendance = attendance;

    try {
      const { error } = await supabase.from("applications").update(patch).eq("id", id).eq("dossier_access_code", row!.dossier_access_code);
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      return res.status(200).json({ ok: true, patch });
    } catch (err) {
      console.error("[QuickHire] Update Candidate API error:", err);
      return res.status(500).json({ error: "Failed to update candidate record." });
    }
  }

  return res.status(405).json({ error: "Method not allowed. Use GET or POST." });
}

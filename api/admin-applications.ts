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

const RESUME_BUCKET = "resumes";
const VOICE_BUCKET = "voice-notes";
const RESUME_PUBLIC_MARK = `/storage/v1/object/public/${RESUME_BUCKET}/`;
const VOICE_PATH_PREFIX = "voice-notes:";

// cv_path holds a public URL for uploads made through /api/upload, and a bare
// path for older rows. Turn either into the object key the bucket uses.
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

// voice_notes[].path is stored as "voice-notes:<key>".
function voiceObjectKey(path: unknown): string {
  const raw = typeof path === "string" ? path.trim() : "";
  if (!raw) return "";
  const key = raw.startsWith(VOICE_PATH_PREFIX) ? raw.slice(VOICE_PATH_PREFIX.length) : raw;
  if (!key || /^https?:\/\//i.test(key)) return "";
  if (key.split("/").some((part) => !part || part === "." || part === "..")) return "";
  return key;
}

type AssetRow = { id: string; cv_path?: string | null; voice_notes?: unknown };

function collectKeys(rows: AssetRow[]) {
  const resumeKeys = new Set<string>();
  const voiceKeys = new Set<string>();
  for (const row of rows) {
    const resume = resumeObjectKey(row.cv_path);
    if (resume) resumeKeys.add(resume);
    const notes = Array.isArray(row.voice_notes) ? row.voice_notes : [];
    for (const note of notes) {
      const path = note && typeof note === "object" ? (note as { path?: unknown }).path : undefined;
      const key = voiceObjectKey(path);
      if (key) voiceKeys.add(key);
    }
  }
  return { resumeKeys: [...resumeKeys], voiceKeys: [...voiceKeys] };
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  res.setHeader("Cache-Control", "private, no-store");

  if (!SUPABASE_SERVICE_KEY) {
    res.status(500).json({ error: "Server storage credentials are not configured." });
    return;
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false },
  });

  const authHeader = req.headers?.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    res.status(401).json({ error: "Sign in as a QuickHire admin to delete candidate records." });
    return;
  }

  const { data: userRes, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userRes?.user) {
    res.status(401).json({ error: "Sign in as a QuickHire admin to delete candidate records." });
    return;
  }
  const user = userRes.user;
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  const isAdmin = Boolean(roleRow) || user.app_metadata?.role === "admin";
  if (!isAdmin) {
    res.status(403).json({ error: "Only a QuickHire admin can delete candidate records." });
    return;
  }

  let body: any = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: "Invalid request body." });
      return;
    }
  }

  // Flip a candidate bucket between public and private. Candidate documents
  // must not be readable by anyone holding a URL.
  if (body?.action === "set_bucket_visibility") {
    const bucket = String(body.bucket || "");
    if (![RESUME_BUCKET, VOICE_BUCKET].includes(bucket)) {
      res.status(400).json({ error: "Unknown bucket." });
      return;
    }
    const isPublic = Boolean(body.public);
    try {
      const { data, error } = await supabase.storage.updateBucket(bucket, { public: isPublic });
      if (error) throw error;
      res.status(200).json({ ok: true, bucket, public: (data as { public?: boolean } | null)?.public ?? isPublic });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Could not change the bucket visibility." });
    }
    return;
  }

  // Read-only inventory of stored candidate assets. Used to find objects that
  // outlived their application row.
  if (body?.action === "list_assets") {
    const bucket = String(body.bucket || "");
    if (![RESUME_BUCKET, VOICE_BUCKET].includes(bucket)) {
      res.status(400).json({ error: "Unknown bucket." });
      return;
    }
    try {
      const objects: { bucket: string; path: string; size: number; created_at: string | null }[] = [];
      const walk = async (prefix: string, depth: number) => {
        if (depth > 3) return;
        const { data, error } = await supabase.storage.from(bucket).list(prefix, {
          limit: 200,
          sortBy: { column: "created_at", order: "desc" },
        });
        if (error) throw error;
        for (const entry of data ?? []) {
          const path = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (!entry.id) {
            await walk(path, depth + 1);
            continue;
          }
          objects.push({
            bucket,
            path,
            size: Number((entry.metadata as any)?.size ?? 0),
            created_at: entry.created_at ?? null,
          });
        }
      };
      await walk("", 0);
      res.status(200).json({ ok: true, count: objects.length, objects });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Could not list stored assets." });
    }
    return;
  }

  // Remove named objects that no application row references. Refuses anything
  // still attached to a candidate record.
  if (body?.action === "delete_assets") {
    const bucket = String(body.bucket || "");
    if (![RESUME_BUCKET, VOICE_BUCKET].includes(bucket)) {
      res.status(400).json({ error: "Unknown bucket." });
      return;
    }
    const keys: string[] = Array.isArray(body.keys)
      ? [...new Set<string>((body.keys as unknown[]).filter((k): k is string => typeof k === "string" && k.trim().length > 0))]
      : [];
    if (!keys.length) {
      res.status(400).json({ error: "No object keys given." });
      return;
    }
    if (keys.length > 50) {
      res.status(400).json({ error: "Delete at most 50 objects at a time." });
      return;
    }
    try {
      const { data: rows, error: readErr } = await supabase
        .from("applications")
        .select("id, cv_path, voice_notes");
      if (readErr) throw readErr;
      const referenced = collectKeys((rows ?? []) as AssetRow[]);
      const live = new Set(bucket === RESUME_BUCKET ? referenced.resumeKeys : referenced.voiceKeys);
      const blocked = keys.filter((key) => live.has(key));
      if (blocked.length) {
        res.status(409).json({ error: "Some objects still belong to an application.", blocked });
        return;
      }
      const { data: removed, error: removeErr } = await supabase.storage.from(bucket).remove(keys);
      if (removeErr) throw removeErr;
      res.status(200).json({
        ok: true,
        bucket,
        removed: (removed ?? []).map((item: any) => item?.name ?? item?.path ?? null).filter(Boolean),
        removedCount: removed?.length ?? 0,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Could not remove the objects." });
    }
    return;
  }

  if (body?.action !== "delete_applications") {
    res.status(400).json({ error: "Unknown action." });
    return;
  }

  const ids: string[] = Array.isArray(body.ids)
    ? [...new Set<string>((body.ids as unknown[]).filter((id): id is string => typeof id === "string" && id.trim().length > 0))]
    : [];
  if (!ids.length) {
    res.status(400).json({ error: "No applications selected." });
    return;
  }
  if (ids.length > 200) {
    res.status(400).json({ error: "Delete at most 200 applications at a time." });
    return;
  }

  try {
    const { data: rows, error: readErr } = await supabase
      .from("applications")
      .select("id, cv_path, voice_notes")
      .in("id", ids);
    if (readErr) throw readErr;

    const { resumeKeys, voiceKeys } = collectKeys((rows ?? []) as AssetRow[]);

    // Objects first: if a bucket call fails the row stays, so "Delete
    // Permanently" never leaves an unreferenced CV or voice note behind.
    let resumesRemoved = 0;
    if (resumeKeys.length) {
      const { data: removedResumes, error: resumeErr } = await supabase.storage
        .from(RESUME_BUCKET)
        .remove(resumeKeys);
      if (resumeErr) throw new Error(`CV cleanup failed: ${resumeErr.message}`);
      resumesRemoved = removedResumes?.length ?? 0;
    }

    let voiceRemoved = 0;
    if (voiceKeys.length) {
      const { data: removedVoice, error: voiceErr } = await supabase.storage
        .from(VOICE_BUCKET)
        .remove(voiceKeys);
      if (voiceErr) throw new Error(`Voice note cleanup failed: ${voiceErr.message}`);
      voiceRemoved = removedVoice?.length ?? 0;
    }

    const { error: deleteErr, count } = await supabase
      .from("applications")
      .delete()
      .in("id", ids);
    if (deleteErr) throw deleteErr;

    res.status(200).json({
      ok: true,
      count: count ?? ids.length,
      assets: { resumes: resumesRemoved, voiceNotes: voiceRemoved },
    });
  } catch (err: any) {
    console.error("[QuickHire] admin application delete failed:", err?.message || err);
    res.status(500).json({ error: err?.message || "Could not delete the application." });
  }
}

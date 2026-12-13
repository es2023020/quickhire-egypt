// CVs live in the private "resumes" bucket, so every read is a short-lived
// signed URL minted here with the service role. cv_path holds either a legacy
// public URL or a bare object key; both resolve to the same storage key.
export const RESUME_BUCKET = "resumes";
const RESUME_PUBLIC_MARK = `/storage/v1/object/public/${RESUME_BUCKET}/`;

export function resumeObjectKey(cvPath: unknown): string {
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
export async function signCvUrl(supabase: any, cvPath: unknown, expiresIn = 600): Promise<string | null> {
  const key = resumeObjectKey(cvPath);
  if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) return null;
  const { data } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(key, expiresIn);
  return data?.signedUrl ?? null;
}

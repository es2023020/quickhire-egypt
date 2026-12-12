import { supabase } from "@/integrations/supabase/client";

/**
 * QuickHire Egypt — Cloud Storage Client Utility
 * Handles asset uploading to Supabase Storage via secure serverless endpoint (/api/upload).
 */

export async function uploadCandidateAsset({
  file,
  bucket,
  candidateId,
  fileName,
}: {
  file: File | Blob;
  bucket: "resumes" | "voice-notes";
  candidateId?: string;
  fileName?: string;
}): Promise<{ publicUrl: string | null; path: string; uploadReceipt?: string } | null> {
  try {
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });

    const res = await fetch("/api/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        bucket,
        fileName: fileName || (file instanceof File ? file.name : undefined),
        fileData: base64Data,
        candidateId,
        contentType: file.type,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.path && (data.publicUrl || data.uploadReceipt)) {
        return {
          publicUrl: data.publicUrl || null,
          uploadReceipt: data.uploadReceipt || undefined,
          path: data.path as string,
        };
      }
    } else {
      console.warn(`[QuickHire Storage] /api/upload returned ${res.status}:`, await res.text());
    }
  } catch (err) {
    console.warn("[QuickHire Storage] Upload error, falling back to database persistence:", err);
  }

  return null;
}

export async function resolveAdminVoiceUrl(path?: string | null): Promise<string | null> {
  if (!path) return null;
  let key = "";
  if (path.startsWith("voice-notes:")) key = path.slice("voice-notes:".length);
  else {
    try {
      const url = new URL(path);
      const prefix = "/storage/v1/object/public/voice-notes/";
      if (url.origin === new URL(import.meta.env.VITE_SUPABASE_URL || "https://nwkztzuwmrceixlnkuui.supabase.co").origin && url.pathname.startsWith(prefix)) {
        key = decodeURIComponent(url.pathname.slice(prefix.length));
      }
    } catch { return null; }
  }
  if (!key) return null;
  const { data } = await supabase.storage.from("voice-notes").createSignedUrl(key, 600);
  return data?.signedUrl ?? null;
}

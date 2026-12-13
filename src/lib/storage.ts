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
  onProgress,
}: {
  file: File | Blob;
  bucket: "resumes" | "voice-notes";
  candidateId?: string;
  fileName?: string;
  onProgress?: (fraction: number) => void;
}): Promise<{ publicUrl: string | null; path: string; uploadReceipt?: string } | null> {
  try {
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });

    // XHR (not fetch) so the applicant sees real upload progress instead of a frozen button.
    const result = await new Promise<{ ok: boolean; status: number; json: any; text: string }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload");
      xhr.setRequestHeader("Content-Type", "application/json");
      // Without a timeout a stalled upload never settles: no success, no error,
      // and the candidate is left pressing submit on a dead button.
      xhr.timeout = 120000;
      xhr.upload.onprogress = (e) => {
        if (onProgress && e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        let json: any = null;
        try {
          json = JSON.parse(xhr.responseText || "{}");
        } catch {
          json = null;
        }
        onProgress?.(1);
        resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, json, text: xhr.responseText });
      };
      xhr.onerror = () => reject(new Error("Network error during upload. Check your connection and try again."));
      xhr.ontimeout = () => reject(new Error("The upload took too long and was stopped. Try again on a better connection."));
      xhr.send(
        JSON.stringify({
          bucket,
          fileName: fileName || (file instanceof File ? file.name : undefined),
          fileData: base64Data,
          candidateId,
          contentType: file.type,
        })
      );
    });

    if (result.ok && result.json) {
      const data = result.json;
      if (data?.path && (data.publicUrl || data.uploadReceipt)) {
        return {
          publicUrl: data.publicUrl || null,
          uploadReceipt: data.uploadReceipt || undefined,
          path: data.path as string,
        };
      }
    } else {
      console.warn(`[QuickHire Storage] /api/upload returned ${result.status}:`, result.text?.slice(0, 300));
      // A refused upload has to say why. Without this the applicant only saw the
      // generic "could not upload" line and had no idea it was a wait, not a fault.
      const serverMessage = typeof result.json?.error === "string" ? result.json.error : "";
      if (serverMessage && (result.status === 429 || result.status === 413)) {
        throw new Error(serverMessage);
      }
    }
  } catch (err) {
    console.warn("[QuickHire Storage] Upload error:", err);
    throw err instanceof Error ? err : new Error("Upload failed. Please try again.");
  }

  return null;
}

export async function resolveAdminVoiceUrls(candidateId: string): Promise<Array<string | null>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Admin sign-in required.");
  const res = await fetch(`/api/wave?candidate_id=${encodeURIComponent(candidateId)}`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Recordings temporarily unavailable.");
  const body = await res.json();
  return Array.isArray(body.urls) ? body.urls : [];
}

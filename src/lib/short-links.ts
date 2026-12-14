// Short links for anything a person copies into a message.
//
// A dossier link used to be /c/<36-char uuid>?code=<8 chars>, about 90 characters,
// which reads as a tracking link in WhatsApp. The same destination now fits in
// /r/<22>.<8>: the id in base64url (a uuid is 16 bytes, so 22 characters) and the
// access code after a dot. The dot is safe as a separator because base64url never
// contains one.
//
// The old /c/ links keep working: nothing already sent breaks.

export function encodeIdForUrl(id: string): string {
  // Ids in this database are uuids written as text. Encode the hex bytes rather
  // than the string so 36 characters become 22.
  const hex = id.replace(/-/g, "");
  if (/^[0-9a-fA-F]{32}$/.test(hex)) {
    let binary = "";
    for (let i = 0; i < 32; i += 2) binary += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  // Anything that is not a uuid is encoded as text so the route still resolves.
  return btoa(id).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeIdFromUrl(encoded: string): string | null {
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
    if (binary.length === 16) {
      const hex = [...binary].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    // Anything that decodes to something which cannot be an id is not a link
    // this site made: a mistyped short link should fall back to the job list
    // rather than land on an empty dossier page.
    return /^[0-9a-zA-Z][0-9a-zA-Z-]{7,}$/.test(binary) ? binary : null;
  } catch {
    return null;
  }
}

export function dossierShortPath(applicationId: string, accessCode?: string | null): string {
  const base = `/r/${encodeIdForUrl(applicationId)}`;
  return accessCode ? `${base}.${accessCode}` : base;
}

export function dossierShortUrl(origin: string, applicationId: string, accessCode?: string | null): string {
  return `${origin}${dossierShortPath(applicationId, accessCode)}`;
}

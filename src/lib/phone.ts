/**
 * One Egyptian mobile number rule, used by the apply form, the track page and
 * both server routes. Stored form is always E.164 (+201234567890); lookups
 * accept the leading-zero or +20 form of the same number.
 */
export type EgyptMobile =
  | { ok: true; e164: string; national: string; local: string }
  | { ok: false; reason: string };

export function normalizeEgyptMobile(raw: string | null | undefined): EgyptMobile {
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

/** Every stored form the same number can legitimately appear as. */
export function egyptMobileLookupForms(raw: string | null | undefined): string[] {
  const parsed = normalizeEgyptMobile(raw);
  if (!parsed.ok) return [];
  return [parsed.e164, parsed.local, parsed.national, `0020${parsed.national}`, `20${parsed.national}`];
}

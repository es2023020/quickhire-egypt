/**
 * Mixed Arabic and English on one line is where layout goes wrong: a phone
 * number, a bracket or a date written after an Arabic run can be reordered by
 * the browser's bidirectional algorithm and land at the wrong end of the line.
 *
 * isolate() wraps a run in Unicode isolates, so the surrounding direction never
 * reaches inside it and what is inside never leaks out. Use it wherever a name,
 * a city or a sentence that may be Arabic is dropped into English text: emails,
 * WhatsApp messages, page titles, and any label that mixes the two.
 */
const RLI = "\u2067"; // right-to-left isolate
const PDI = "\u2069"; // pop directional isolate

export function hasArabic(value: string | null | undefined): boolean {
  return /[\u0600-\u06FF\u0750-\u077F]/.test(value || "");
}

export function isolate(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  return hasArabic(text) ? `${RLI}${text}${PDI}` : text;
}

/** Arabic-Indic and Persian digits folded to Latin, for anything parsed as a number. */
export function toLatinDigits(value: string | null | undefined): string {
  return (value || "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** The attribute pair for a block that may be Arabic. */
export function dirProps(value: string | null | undefined): { dir: "rtl" | "ltr"; lang?: "ar" } {
  return hasArabic(value) ? { dir: "rtl", lang: "ar" } : { dir: "ltr" };
}

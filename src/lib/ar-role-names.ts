// The employer's job title stays exactly as they wrote it. Arabic searchers type
// Arabic, though, so the Arabic page carries an Arabic role name in front of it:
// both are present, and the page can be found either way.
const AR_ROLE_RULES: Array<[RegExp, string]> = [
  [/customer (care|service|support)|خدمة عملاء/i, "خدمة عملاء"],
  [/call ?center|كول سنتر/i, "كول سنتر"],
  [/telesales|تيلي سيلز/i, "تيلي سيلز"],
  [/telemarket/i, "تيلي ماركتنج"],
  [/cold call/i, "كولد كولينج"],
  [/business development|(^|\W)sdr(\W|$)/i, "تطوير أعمال"],
  [/account executive/i, "أكاونت إكزيكيوتيف"],
  [/property|real estate|عقار/i, "استشاري عقاري"],
  [/technical support|دعم فني/i, "دعم فني"],
  [/data entry/i, "إدخال بيانات"],
  [/receptionist/i, "استقبال"],
  [/moderat/i, "مودريشن"],
  [/quality/i, "جودة"],
  [/team ?leader|supervisor/i, "تيم ليدر"],
  [/back ?office/i, "باك أوفيس"],
  [/social media/i, "سوشيال ميديا"],
  [/recruit|human resources|\bhr\b/i, "توظيف"],
  [/accountant|accounting/i, "محاسبة"],
  [/sales|مبيعات/i, "مبيعات"],
];

export function arabicRoleName(offer: { title?: string | null; category?: string | null }): string {
  // The title first: it is the words on the advert, and a broad category must not
  // relabel a role whose own title says something more specific.
  for (const source of [offer.title ?? "", offer.category ?? ""]) {
    for (const [re, name] of AR_ROLE_RULES) if (re.test(source)) return name;
  }
  return "وظيفة";
}

/** "خدمة عملاء — Customer care representative, English (remote) | QuickHire", shortened only at the suffix. */
export function arabicRoleTitle(offer: { title?: string | null; category?: string | null }): string {
  const employer = (offer.title ?? "").trim();
  const base = employer ? `${arabicRoleName(offer)} — ${employer}` : arabicRoleName(offer);
  const withSuffix = `${base} | QuickHire`;
  return withSuffix.length <= 65 ? withSuffix : base;
}

export interface FeeTier {
  id: string;
  label: string;
  languages: string;
  feeEgp: number;
  guaranteeDays: number;
}

export const FIXED_FEE_SCHEDULE: FeeTier[] = [
  {
    id: "arabic",
    label: "Arabic Domestic & Sales",
    languages: "Arabic",
    feeEgp: 3000,
    guaranteeDays: 30,
  },
  {
    id: "english",
    label: "English BPO & Sales",
    languages: "English (B2 / C1)",
    feeEgp: 5000,
    guaranteeDays: 30,
  },
  {
    id: "southern_eu",
    label: "French, Italian & Spanish",
    languages: "French / Italian / Spanish",
    feeEgp: 14000,
    guaranteeDays: 45,
  },
  {
    id: "german_dutch",
    label: "German & Dutch Accounts",
    languages: "German / Dutch",
    feeEgp: 22000,
    guaranteeDays: 60,
  },
];

export function calculateFixedPlacementFee(
  offerTitle: string,
  language?: string | null
): { fee: number; tier: string; guaranteeDays: number } {
  const lang = (language || "").toLowerCase();
  const title = (offerTitle || "").toLowerCase();

  if (
    lang.includes("german") ||
    lang.includes("deutsch") ||
    lang.includes("dutch") ||
    title.includes("german") ||
    title.includes("dutch")
  ) {
    return { fee: 22000, tier: "German & Dutch Accounts", guaranteeDays: 60 };
  }
  if (
    lang.includes("french") ||
    lang.includes("français") ||
    lang.includes("italian") ||
    lang.includes("spanish") ||
    title.includes("french") ||
    title.includes("italian") ||
    title.includes("spanish")
  ) {
    return { fee: 14000, tier: "French, Italian & Spanish", guaranteeDays: 45 };
  }
  if (lang.includes("arabic") || title.includes("arabic") || title.includes("عربي")) {
    return { fee: 3000, tier: "Arabic Domestic & Sales", guaranteeDays: 30 };
  }
  return { fee: 5000, tier: "English BPO & Sales", guaranteeDays: 30 };
}

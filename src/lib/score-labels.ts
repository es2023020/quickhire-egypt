// The score in english_score is command of the role's language, not English. The
// catalogue is 23 English roles and 25 in other languages, so the label follows the
// role wherever the role language is known.

const NAMES: Record<string, string> = {
  english: "English",
  german: "German",
  spanish: "Spanish",
  french: "French",
  italian: "Italian",
  dutch: "Dutch",
  portuguese: "Portuguese",
  arabic: "Arabic",
  turkish: "Turkish",
  russian: "Russian",
  polish: "Polish",
  romanian: "Romanian",
  greek: "Greek",
};

export function roleLanguageName(language?: string | null): string {
  const key = (language || "").trim().toLowerCase();
  return NAMES[key] || (language ? language.trim() : "");
}

export function languageScoreLabel(language?: string | null): string {
  const name = roleLanguageName(language);
  return name ? `${name} fluency` : "Role language";
}

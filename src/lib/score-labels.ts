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

/**
 * The level the form asks for, in the language the job is actually in. CEFR is
 * how European languages are described; nobody in Cairo describes their own
 * Arabic as C1, so Arabic gets its own words.
 */
export function languageLevelLabel(language?: string | null): string {
  const name = roleLanguageName(language);
  if (!name) return "Language level";
  if (name.toLowerCase() === "arabic") return "Arabic level";
  return `${name} level`;
}

export function languageLevelOptions(language?: string | null): string[] {
  const name = roleLanguageName(language).toLowerCase();
  if (name === "arabic") {
    return ["", "Native", "Fluent", "Good", "Basic"];
  }
  return ["", "B1 – Intermediate", "B2 – Upper Intermediate", "C1 – Advanced", "C2 – Fluent / Native"];
}

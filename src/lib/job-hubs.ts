import data from "@/content/job-hubs.json";

/**
 * The hub pages: one per role family, language and city, in English and Arabic.
 *
 * The copy lives in src/content/job-hubs.json and is inlined into the serverless
 * functions by scripts/build-hubs.mjs, so the page a crawler gets and the page a
 * candidate gets are the same page. The roles on a hub come from the live board
 * at request time: a hub with nothing open is not served and is not in the
 * sitemap, which is what stops these pages turning into empty doorways.
 */

export type HubSection = {
  h2?: string;
  paragraphs?: string[];
  bullets?: string[];
  roles?: boolean;
};

export type HubCopy = {
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: HubSection[];
};

export type HubMatch = {
  languages?: string[];
  notLanguages?: string[];
  cities?: string[];
  locationAny?: string[];
  shiftAny?: string[];
  titleAny?: string[];
};

export type JobHub = { slug: string; match: HubMatch; ar: HubCopy; en: HubCopy };

export type HubRole = {
  slug: string;
  title?: string | null;
  company?: string | null;
  location?: string | null;
  salary_text?: string | null;
  language?: string | null;
  category?: string | null;
  shift_type?: string | null;
  status?: string | null;
};

export const JOB_HUBS: JobHub[] = (data as { hubs: JobHub[] }).hubs;

export function hubBySlug(slug: string): JobHub | undefined {
  return JOB_HUBS.find((hub) => hub.slug === slug);
}

/** Keep in sync with hubMatches in api/offer-page.ts: same rule, both sides. */
export function hubMatches(hub: JobHub, role: HubRole): boolean {
  const m = hub.match || {};
  const title = `${role.title || ""} ${role.category || ""}`.toLowerCase();
  const location = String(role.location || "").toLowerCase();
  const language = String(role.language || "English").toLowerCase();
  const shift = String(role.shift_type || "").toLowerCase();
  const anyOf = (list: string[] | undefined, value: string) =>
    !list || list.some((item) => value.includes(String(item).toLowerCase()));
  if (m.languages && !m.languages.some((l) => l.toLowerCase() === language)) return false;
  if (m.notLanguages && m.notLanguages.some((l) => l.toLowerCase() === language)) return false;
  if (!anyOf(m.cities, location)) return false;
  if (!anyOf(m.locationAny, location)) return false;
  if (!anyOf(m.shiftAny, shift)) return false;
  if (!anyOf(m.titleAny, title)) return false;
  return true;
}

export function hubRoles(hub: JobHub, roles: HubRole[]): HubRole[] {
  return roles.filter((role) => role.status !== "on_hold" && hubMatches(hub, role));
}

/** Hubs that currently carry at least one live role, in the order they are written. */
export function liveHubs(roles: HubRole[]): JobHub[] {
  return JOB_HUBS.filter((hub) => hubRoles(hub, roles).length > 0);
}

export function hubPath(hub: JobHub, lang: "en" | "ar"): string {
  return lang === "ar" ? `/ar/jobs/${hub.slug}` : `/jobs/${hub.slug}`;
}

/** The pay the board actually shows for this group, as the employers wrote it. */
export function hubPay(roles: HubRole[]): { min: number; max: number } | null {
  const numbers: number[] = [];
  for (const role of roles) {
    const raw = String(role.salary_text || "");
    if (/discuss|negotiable|tbd/i.test(raw)) continue;
    const found = (raw.match(/\d[\d,.]*/g) || [])
      .map((n) => Number(n.replace(/[,.]/g, "")))
      .filter((n) => Number.isFinite(n) && n >= 100);
    numbers.push(...found);
  }
  if (!numbers.length) return null;
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}

export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

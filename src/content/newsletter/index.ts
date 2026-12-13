/**
 * The newsletter's single source of truth.
 *
 * The archive page, the issue pages, the prerendered head tags, the sitemap and
 * the email build all read from this file. An issue is written once and shows
 * up in all of them together, which is the only way the web version and the
 * emailed version can never disagree.
 */
import raw from "./issues.json";
import type { NewsletterIssue } from "./types";

export type { NewsletterIssue, NewsletterRole, NewsletterBlock } from "./types";

/** Newest first. The archive renders in this order. */
export const ISSUES = raw as NewsletterIssue[];

export const LATEST_ISSUE = ISSUES[0];

export function issueBySlug(slug: string): NewsletterIssue | undefined {
  return ISSUES.find((issue) => issue.slug === slug);
}

/** The permanent address of an issue, always relative to the site origin. */
export function issuePath(slug: string): string {
  return `/newsletter/${slug}`;
}

export const NEWSLETTER_PATH = "/newsletter";

/** "Issue 03 - 27 December 2026" */
export function issueLabel(issue: NewsletterIssue): string {
  const date = new Date(`${issue.publishedAt}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return `Issue ${String(issue.number).padStart(2, "0")} · ${date}`;
}

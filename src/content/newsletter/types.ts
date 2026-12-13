/**
 * Shape of one newsletter issue.
 *
 * The format is fixed on purpose. Every issue carries the same five parts, in
 * the same order, so a reader learns where to look and can stop reading at the
 * end of the part they came for:
 *
 *   1. opening    - two or three paragraphs, one idea
 *   2. roles      - three to five live roles, pay copied from the listing
 *   3. useful     - one concrete thing a candidate can use today
 *   4. closing    - one line on what is next, one line on what to do now
 *
 * Two rules that are not negotiable: never invent a role, a salary or a
 * statistic, and copy the employer's pay wording exactly as the listing shows
 * it (net, gross, "up to", "to be discussed" - all of it).
 */

export type NewsletterBlock =
  | { type: "p"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "callout"; text: string };

export type NewsletterRole = {
  title: string;
  employer: string;
  location: string;
  /** The listing's own salary text, word for word. */
  pay: string;
  /** One line on why this role is on the list. Not a sales pitch. */
  note: string;
  /** Slug of the live listing on /offers. Never a made-up slug. */
  offerSlug: string;
};

export type NewsletterIssue = {
  number: number;
  /** Permanent URL segment: /newsletter/issue-01. Never reused, never renumbered. */
  slug: string;
  /** YYYY-MM-DD */
  publishedAt: string;
  title: string;
  /** One line used for the archive, the meta description and the email preheader. */
  dek: string;
  subject: string;
  preheader: string;
  opening: NewsletterBlock[];
  rolesIntro: string;
  roles: NewsletterRole[];
  useful: { heading: string; blocks: NewsletterBlock[] };
  closing: NewsletterBlock[];
};

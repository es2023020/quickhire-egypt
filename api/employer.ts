import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// ─── email: generated from api/_email.ts, do not edit here ───
import { randomFillSync as emailRandomFillSync } from "node:crypto";
// Transactional email. Self-contained on purpose: a module imported into an api/
// function is not bundled the way the app is, so this file is copied into each
// function that sends mail by scripts/sync-email.mjs and checked by --check.
//
// Provider: Resend, behind one small adapter so it can be swapped without
// touching a template. Env:
//   RESEND_API_KEY   - the key
//   EMAIL_FROM       - "QuickHire <jobs@quickhire-eg.com>" once the domain is
//                      verified; defaults to Resend's test sender until then
//   EMAIL_REPLY_TO   - defaults to quickhireg@gmail.com, the inbox a person reads
//   SITE_ORIGIN      - absolute links in the mail

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const EMAIL_TIMEOUT_MS = 8000;
const DEFAULT_FROM = "QuickHire <onboarding@resend.dev>";
const DEFAULT_REPLY_TO = "quickhireg@gmail.com";

// Arabic inside an English line can reorder around punctuation. Isolating the
// run keeps a name, a city or a number where the writer put it.
const RLI = "\u2067";
const PDI = "\u2069";
/** 2026-12-20 becomes 20 December 2026: a candidate should never read a raw ISO date. */
function readableDate(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!iso) return text;
  const [, y, m, d] = iso;
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const month = months[Number(m) - 1];
  if (!month) return text;
  return `${Number(d)} ${month} ${y}`;
}

function isolateName(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  return /[\u0600-\u06FF]/.test(text) ? `${RLI}${text}${PDI}` : text;
}

function emailConfig() {
  const origin = (process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN || "https://quickhire-egypt.vercel.app").replace(/\/$/, "");
  return {
    apiKey: (process.env.RESEND_API_KEY || "").trim(),
    from: (process.env.EMAIL_FROM || "").trim() || DEFAULT_FROM,
    replyTo: (process.env.EMAIL_REPLY_TO || "").trim() || DEFAULT_REPLY_TO,
    origin,
  };
}

/**
 * Whether a message can reach someone who is not the account owner.
 *
 * Resend's own test sender (onboarding@resend.dev) only ever delivers to the
 * account that owns the key. Anything collected while that is the sender is a
 * list of people who will never receive a word, so callers that collect
 * addresses must ask this first and stay closed until a real domain is verified.
 */
function emailDeliversToAnyone(): boolean {
  const { apiKey, from } = emailConfig();
  if (!apiKey) return false;
  const address = (from.match(/<([^>]+)>/)?.[1] || from).trim().toLowerCase();
  const domain = address.split("@")[1] || "";
  if (!domain) return false;
  return domain !== "resend.dev" && !domain.endsWith(".resend.dev");
}

type EmailResult = { ok: boolean; id?: string; error?: string; skipped?: boolean };

async function sendEmail(message: { to: string; subject: string; html: string; text: string }): Promise<EmailResult> {
  const { apiKey, from, replyTo } = emailConfig();
  if (!apiKey) {
    console.warn("[QuickHire Email] RESEND_API_KEY is not set; nothing sent to", message.to);
    return { ok: false, skipped: true, error: "Email is not configured." };
  }
  if (!message.to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(message.to)) {
    return { ok: false, error: "No valid recipient address." };
  }
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [message.to],
        reply_to: replyTo,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("[QuickHire Email] provider refused:", res.status, body?.message || body?.error || "");
      return { ok: false, error: body?.message || `Provider returned ${res.status}` };
    }
    return { ok: true, id: body?.id };
  } catch (err) {
    const message_ = err instanceof Error ? err.message : String(err);
    console.error("[QuickHire Email] send failed:", message_);
    return { ok: false, error: message_ };
  }
}

// ── Layout ───────────────────────────────────────────────────────────────────
// Same colours and type as the site, built for a phone: one column, no images to
// load, nothing that collapses into a mess in Gmail.

function emailEscapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type EmailBlock = { text: string } | { button: { label: string; href: string } } | { detail: { label: string; value: string }[] };

function renderEmail(options: {
  preheader: string;
  heading: string;
  blocks: EmailBlock[];
  signoff?: string;
}): { html: string; text: string } {
  const { origin } = emailConfig();
  const parts: string[] = [];
  const textParts: string[] = [options.heading, ""];

  for (const block of options.blocks) {
    if ("text" in block) {
      parts.push(`<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7">${emailEscapeHtml(block.text)}</p>`);
      textParts.push(block.text, "");
    } else if ("detail" in block) {
      const rows = block.detail
        .map(
          (d) =>
            `<tr><td style="padding:6px 0;font-size:13px;color:#a1a1aa;width:38%">${emailEscapeHtml(d.label)}</td><td style="padding:6px 0;font-size:15px;color:#ffffff;font-weight:600">${emailEscapeHtml(d.value)}</td></tr>`
        )
        .join("");
      parts.push(
        `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;border-top:1px solid #27272a;border-bottom:1px solid #27272a">${rows}</table>`
      );
      textParts.push(block.detail.map((d) => `${d.label}: ${d.value}`).join("\n"), "");
    } else {
      parts.push(
        `<p style="margin:0 0 20px"><a href="${emailEscapeHtml(block.button.href)}" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;font-size:15px;padding:13px 22px;border-radius:12px;text-decoration:none">${emailEscapeHtml(block.button.label)}</a></p>`
      );
      textParts.push(`${block.button.label}: ${block.button.href}`, "");
    }
  }

  const signoff = options.signoff ?? "QuickHire";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${emailEscapeHtml(options.heading)}</title></head>
<body style="margin:0;padding:0;background:#08090b">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${emailEscapeHtml(options.preheader)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#08090b;padding:28px 16px">
<tr><td align="center">
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#0e1013;border:1px solid #1f2126;border-radius:18px;padding:28px 24px">
<tr><td style="padding-bottom:20px">
<span style="font-size:13px;letter-spacing:2px;color:#b6ff2e;font-weight:700">QUICKHIRE</span>
<span style="font-size:11px;letter-spacing:1.5px;color:#71717a;font-weight:600"> EGYPT</span>
</td></tr>
<tr><td><h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700">${emailEscapeHtml(options.heading)}</h1></td></tr>
<tr><td>${parts.join("")}</td></tr>
<tr><td style="padding-top:8px;font-size:14px;color:#a1a1aa">${emailEscapeHtml(signoff)}</td></tr>
<tr><td style="padding-top:18px;border-top:1px solid #1f2126;font-size:12px;line-height:1.6;color:#71717a">
Reply to this email and a person reads it.
<br /><a href="${origin}/offers" style="color:#b6ff2e;text-decoration:none">${origin}/offers</a>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = `${textParts.join("\n").trim()}\n\n${signoff}\n\nReply to this email and a person reads it.\n${origin}/offers\n`;
  return { html, text };
}

function firstName(fullName: string): string {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return parts[0] || "there";
}

function trackLink(origin: string, reference: string): string {
  return `${origin}/track?id=${encodeURIComponent(reference)}`;
}

// ── Templates ────────────────────────────────────────────────────────────────

function candidateConfirmationEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
  applicationId: string;
  reference: string;
  newsletterConfirmUrl?: string;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const link = trackLink(origin, input.applicationId.slice(-6));
  const { html, text } = renderEmail({
    preheader: `Your application for ${input.roleTitle} is in.`,
    heading: `Your application for ${input.roleTitle} is in`,
    blocks: [
      { text: `Hi ${isolateName(firstName(input.fullName))},` },
      { text: `Nothing else is needed from you right now. The ${input.company} team reviews applications and QuickHire tells you what happens next.` },
      { detail: [
        { label: "Role", value: input.roleTitle },
        { label: "Reference", value: input.reference },
        { label: "Your code", value: input.applicationId.slice(-6).toUpperCase() },
      ] },
      { text: "Keep the code above. You will need it to open your interview details if one is booked." },
      { button: { label: "See where your application stands", href: link } },
      { text: `If a different role fits you better, everything we have is at ${origin}/offers. Applying takes about two minutes.` },
      // The letter is offered here, in the one email an applicant already gets,
      // rather than as a marketing checkbox on the application form. Tapping the
      // button is the opt-in: no second confirmation.
      ...(input.newsletterConfirmUrl
        ? [
            { text: "One thing before you go. Every Sunday I send a short letter: the roles worth applying for that week, and one thing about this market nobody explains. It is free and it is short. If you want it, tap below. If not, ignore this and nothing changes." },
            { button: { label: "Send me the letter", href: input.newsletterConfirmUrl } },
          ]
        : []),
    ],
  });
  return { subject: `Your application for ${input.roleTitle}`, html, text };
}

function employerNewApplicationEmail(input: {
  company: string;
  candidateName: string;
  roleTitle: string;
  count: number;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const { html, text } = renderEmail({
    preheader: `${input.candidateName} applied for ${input.roleTitle}.`,
    heading: `${input.candidateName} applied for ${input.roleTitle}`,
    blocks: [
      { text: `Hi ${input.company} team,` },
      { text: `A new application came in today for ${input.roleTitle}.` },
      { text: "The CV, the voice note and the answers are on your pipeline. You can shortlist them, book the interview from inside the app, or pass." },
      { button: { label: "Open the pipeline", href: `${origin}/employer` } },
      { text: "We send the invitation and the gate pass to the candidate once you book, so you never need their number." },
    ],
    signoff: "QuickHire",
  });
  return { subject: `${input.candidateName} applied for ${input.roleTitle}`, html, text };
}

function interviewInvitationEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
  date: string;
  time: string;
  site: string;
  address: string;
  gatePass: string;
  applicationId: string;
  mapsUrl?: string | null;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const when = [readableDate(input.date), input.time].filter(Boolean).join(" at ");
  // A message built before the slot is filled must not read "..., " or "Interview booked: ."
  const subjectWhen = when ? `, ${when}` : "";
  const blocks: EmailBlock[] = [
    { text: `Hi ${isolateName(firstName(input.fullName))},` },
    { text: `Your interview for ${input.roleTitle} with ${input.company} is booked.` },
    { detail: [
      { label: "When", value: when },
      { label: "Where", value: [input.site, input.address].filter(Boolean).join(" - ") },
      { label: "Gate pass", value: input.gatePass },
    ] },
    { text: "Show the gate pass at the entrance. Bring your ID." },
  ];
  if (input.mapsUrl) blocks.push({ button: { label: "Open the location", href: input.mapsUrl } });
  blocks.push({ button: { label: "See your interview details", href: trackLink(origin, input.applicationId.slice(-6)) } });
  blocks.push({ text: "If you cannot make it, tell us from that page and we will move you to another wave." });
  const { html, text } = renderEmail({
    preheader: when ? `Interview booked: ${when}.` : `Interview booked for ${input.roleTitle}.`,
    heading: `Interview booked: ${input.roleTitle}`,
    blocks,
  });
  return { subject: `Interview booked: ${input.roleTitle}${subjectWhen}`, html, text };
}

function applicationRejectedEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const { html, text } = renderEmail({
    preheader: `About your application for ${input.roleTitle}.`,
    heading: `About your application for ${input.roleTitle}`,
    blocks: [
      { text: `Hi ${isolateName(firstName(input.fullName))},` },
      { text: `${input.company} has decided not to take your application for ${input.roleTitle} further.` },
      { text: "That is a decision about this role, not about you. Nothing in your file is closed to other employers on QuickHire, and you can apply again whenever something fits." },
      { button: { label: "See what else is open", href: `${origin}/offers` } },
    ],
  });
  return { subject: `About your application for ${input.roleTitle}`, html, text };
}

function offerExtendedEmail(input: {
  fullName: string;
  roleTitle: string;
  company: string;
  salaryText: string;
  location: string;
  applicationId: string;
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const { html, text } = renderEmail({
    preheader: `${input.company} would like to hire you for ${input.roleTitle}.`,
    heading: `${input.company} would like to hire you`,
    blocks: [
      { text: `Hi ${isolateName(firstName(input.fullName))},` },
      { text: `You have an offer for ${input.roleTitle}.` },
      { detail: [
        { label: "Pay", value: input.salaryText },
        { label: "Location", value: input.location },
      ] },
      { button: { label: "Accept or decline", href: trackLink(origin, input.applicationId.slice(-6)) } },
      { text: "Once you accept, the team calls you to agree a start date. If you decline, nothing else happens and you keep your place on the board." },
    ],
  });
  return { subject: `Offer: ${input.roleTitle} at ${input.company}`, html, text };
}

// ── Newsletter list ──────────────────────────────────────────────────────────
// The list lives in Resend, not in a table: it handles bounces and complaints,
// which is the whole reason a list should not be hand-rolled. Nobody is added
// until they click the link in their own inbox, and the link is signed so no
// storage is needed for the pending state.

function newsletterConfirmEmail(input: { email: string; origin: string; token: string }): { subject: string; html: string; text: string } {
  const confirmUrl = `${input.origin}/n/${input.token}`;
  const unsubscribeUrl = `${input.origin}/x/${input.token}`;
  const { html, text } = renderEmail({
    preheader: "One click and you are on the list.",
    heading: "One click and you are on the list",
    blocks: [
      { text: "You asked for the QuickHire letter: one short email a week with the roles worth your time in Egypt, and the pay exactly as the employer wrote it." },
      { button: { label: "Add me to the list", href: confirmUrl } },
      { text: "If you did not ask for this, ignore it. Nothing happens until you press that button." },
      { text: `Unsubscribe: ${unsubscribeUrl}` },
    ],
  });
  return { subject: "Confirm: the QuickHire letter", html, text };
}

function newsletterWelcomeEmail(input: { email: string; origin: string; token: string }): { subject: string; html: string; text: string } {
  const unsubscribeUrl = `${input.origin}/x/${input.token}`;
  const { html, text } = renderEmail({
    preheader: "You are on the list.",
    heading: "You are on the list",
    blocks: [
      { text: "The letter goes out on Sundays. One email, the roles that are actually open, and the pay as the employer gave it." },
      { button: { label: "Read the latest issue", href: `${input.origin}/newsletter` } },
      { text: `Unsubscribe: ${unsubscribeUrl}` },
    ],
  });
  return { subject: "You are on the QuickHire letter list", html, text };
}

// ── The subscriber list ──────────────────────────────────────────────────────
// The list is ours: one table, service-role only. Each row carries a short
// random token (12 base62 characters, about 70 bits) and the links in the mail
// are /n/<token> and /x/<token>. A token maps to exactly one address, cannot be
// guessed or walked, and never puts an address in a URL where it reads as spam.
//
// status: pending (asked, not confirmed) | confirmed (on the list) | unsubscribed
// Unsubscribed is permanent: an old confirmation link cannot undo it.

type NewsletterRow = { email: string; status: string; token: string | null };

const NEWSLETTER_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function newsletterNewToken(): string {
  // 12 characters of base62 from 12 random bytes, modulo-reduced. Collisions are
  // caught by the unique index; the caller retries once with a fresh value.
  const bytes = new Uint8Array(12);
  emailRandomFillSync(bytes);
  let out = "";
  for (let i = 0; i < 12; i++) out += NEWSLETTER_ALPHABET[bytes[i] % 62];
  return out;
}

async function newsletterRowByEmail(supabase: any, email: string): Promise<NewsletterRow | null> {
  const { data } = await supabase
    .from("newsletter_subscribers")
    .select("email, status, token")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return (data as NewsletterRow) || null;
}

async function newsletterRowByToken(supabase: any, token: string): Promise<NewsletterRow | null> {
  if (!/^[0-9A-Za-z]{8,32}$/.test(token)) return null;
  const { data } = await supabase
    .from("newsletter_subscribers")
    .select("email, status, token")
    .eq("token", token)
    .maybeSingle();
  return (data as NewsletterRow) || null;
}

// Puts a pending row in place and returns its token, so the email can carry a
// short link. Never mails an address that already unsubscribed.
async function newsletterEnsurePending(
  supabase: any,
  email: string,
  source: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  const address = email.trim().toLowerCase();
  if (!address) return { ok: false, error: "No address." };
  try {
    const existing = await newsletterRowByEmail(supabase, address);
    if (existing?.status === "unsubscribed") return { ok: false, error: "unsubscribed" };
    if (existing?.token) return { ok: true, token: existing.token };
    if (existing) {
      const token = newsletterNewToken();
      const { error } = await supabase
        .from("newsletter_subscribers")
        .update({ token, updated_at: new Date().toISOString() })
        .eq("email", address);
      return error ? { ok: false, error: error.message } : { ok: true, token };
    }
    const token = newsletterNewToken();
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: address, status: "pending", source, token, created_at: now, updated_at: now });
    if (error) {
      // A collision on the token is the only expected failure; retry once.
      if (/duplicate|unique/i.test(error.message)) {
        const retry = newsletterNewToken();
        const second = await supabase
          .from("newsletter_subscribers")
          .insert({ email: address, status: "pending", source, token: retry, created_at: now, updated_at: now });
        return second.error ? { ok: false, error: second.error.message } : { ok: true, token: retry };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, token };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function newsletterConfirmByToken(supabase: any, token: string): Promise<{ ok: boolean; email?: string; error?: string }> {
  try {
    const row = await newsletterRowByToken(supabase, token);
    if (!row) return { ok: false, error: "unknown" };
    if (row.status === "unsubscribed") return { ok: false, error: "unsubscribed", email: row.email };
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ status: "confirmed", confirmed_at: now, unsubscribed_at: null, updated_at: now })
      .eq("email", row.email);
    return error ? { ok: false, error: error.message } : { ok: true, email: row.email };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function newsletterUnsubscribeByToken(supabase: any, token: string): Promise<{ ok: boolean; email?: string; error?: string }> {
  try {
    const row = await newsletterRowByToken(supabase, token);
    if (!row) return { ok: false, error: "unknown" };
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ status: "unsubscribed", unsubscribed_at: now, updated_at: now })
      .eq("email", row.email);
    return error ? { ok: false, error: error.message } : { ok: true, email: row.email };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
// ─── end email ───
import crypto from "crypto";

// CVs live in the private "resumes" bucket, so every read is a short-lived
// signed URL minted with the service role. cv_path holds either a legacy public
// URL or a bare object key; both resolve to the same storage key.
const RESUME_BUCKET = "resumes";
const RESUME_PUBLIC_MARK = `/storage/v1/object/public/${RESUME_BUCKET}/`;

function resumeObjectKey(cvPath: unknown): string {
  const raw = typeof cvPath === "string" ? cvPath.trim() : "";
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) {
    const at = raw.indexOf(RESUME_PUBLIC_MARK);
    if (at === -1) return "";
    const tail = raw.slice(at + RESUME_PUBLIC_MARK.length).split("?")[0].split("#")[0];
    try {
      return decodeURIComponent(tail);
    } catch {
      return tail;
    }
  }
  return raw;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function signCvUrl(supabase: any, cvPath: unknown, expiresIn = 600): Promise<string | null> {
  const key = resumeObjectKey(cvPath);
  if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) return null;
  try {
    const { data } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(key, expiresIn);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}

export const config = {
  runtime: "nodejs",
};

const UNDO_WINDOW_MS = 15 * 60 * 1000;

function calculateAgencyPlacementFee(offerTitle: string, language?: string | null): { fee: number; tier: string } {
  const lang = (language || "").toLowerCase();
  const title = (offerTitle || "").toLowerCase();

  if (lang.includes("german") || lang.includes("deutsch") || lang.includes("dutch") || title.includes("german") || title.includes("dutch")) {
    return { fee: 22000, tier: "German & Dutch Accounts" };
  }
  if (lang.includes("french") || lang.includes("français") || lang.includes("italian") || lang.includes("spanish") || title.includes("french") || title.includes("italian")) {
    return { fee: 14000, tier: "French, Italian & Spanish" };
  }
  if (lang.includes("arabic") || title.includes("arabic") || title.includes("عربي")) {
    return { fee: 3000, tier: "Arabic Domestic & Sales" };
  }
  return { fee: 5000, tier: "English BPO & Sales" };
}

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Escape PostgREST LIKE wildcards so a company name can never widen its own filter.
// A display name never establishes ownership of a job or its candidates.
async function fetchEmployerOffers(supabase: any, employer: { id: string }) {
  const { data, error } = await supabase.from("offers").select("*")
    .eq("employer_id", employer.id).order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// Employer removal must not leave candidate files behind in storage.
function resumeKeyOf(cvPath: unknown): string {
  const raw = typeof cvPath === "string" ? cvPath.trim() : "";
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) {
    const mark = "/storage/v1/object/public/resumes/";
    const at = raw.indexOf(mark);
    if (at === -1) return "";
    const tail = raw.slice(at + mark.length).split("?")[0].split("#")[0];
    try {
      return decodeURIComponent(tail);
    } catch {
      return tail;
    }
  }
  return raw;
}

function voiceKeyOf(path: unknown): string {
  const raw = typeof path === "string" ? path.trim() : "";
  if (!raw) return "";
  const key = raw.startsWith("voice-notes:") ? raw.slice("voice-notes:".length) : raw;
  if (/^https?:\/\//i.test(key)) return "";
  return key;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function removeApplicationAssets(supabase: any, rows: any[]): Promise<{ resumes: number; voiceNotes: number }> {
  const resumeKeys = new Set<string>();
  const voiceKeys = new Set<string>();
  for (const row of rows) {
    const cv = resumeKeyOf(row?.cv_path);
    if (cv) resumeKeys.add(cv);
    for (const note of Array.isArray(row?.voice_notes) ? row.voice_notes : []) {
      const key = voiceKeyOf(note?.path);
      if (key) voiceKeys.add(key);
    }
  }
  let resumes = 0;
  let voiceNotes = 0;
  if (resumeKeys.size) {
    const { data } = await supabase.storage.from("resumes").remove([...resumeKeys]);
    resumes = data?.length ?? 0;
  }
  if (voiceKeys.size) {
    const { data } = await supabase.storage.from("voice-notes").remove([...voiceKeys]);
    voiceNotes = data?.length ?? 0;
  }
  return { resumes, voiceNotes };
}

// Only sign object keys already attached to an authorized candidate record.
async function signVoiceNotes(supabase: any, candidateId: string, notes: any) {
  if (!Array.isArray(notes)) return [];
  return Promise.all(notes.map(async (note) => {
    const stored = typeof note.path === "string" ? note.path : "";
    let key = "";
    if (stored.startsWith("voice-notes:")) key = stored.slice("voice-notes:".length);
    if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) {
      return { lang: note.lang, path: null };
    }
    const expected = createHmac("sha256", SUPABASE_SERVICE_KEY)
      .update(JSON.stringify(["quickhire:stored-voice:v1", candidateId, key])).digest("hex");
    if (typeof note.storageProof !== "string" || !/^[a-f0-9]{64}$/.test(note.storageProof) ||
        !timingSafeEqual(Buffer.from(expected), Buffer.from(note.storageProof))) return { lang: note.lang, path: null };
    const { data } = await supabase.storage.from("voice-notes").createSignedUrl(key, 600);
    return { lang: note.lang, path: data?.signedUrl ?? null };
  }));
}

// ── The candidate pipeline is a one-way state machine ────────────────────────
// Every employer move is checked against where the candidate actually is. The
// interface can hide buttons, but only the server can refuse a request, so the
// rules live here.
const EMPLOYER_DECISIONS = ["passed_offer", "passed_alt_account", "passed_backup", "rejected_client", "no_show"] as const;

type CandidateState = {
  status?: string | null;
  outcome_code?: string | null;
  pipeline_stage?: string | null;
  interview_date?: string | null;
};

function employerTransitionError(current: CandidateState, next: { status?: string; outcome_code?: string | null }): string | null {
  // Hired is the end of the line for an employer. A mistake is corrected by
  // QuickHire, not by moving the candidate back.
  if (current.status === "hired") {
    return "This candidate is marked hired, and that is final. Ask QuickHire to correct it if it was a mistake.";
  }

  if (next.outcome_code !== undefined && next.outcome_code !== null) {
    if (!EMPLOYER_DECISIONS.includes(next.outcome_code as (typeof EMPLOYER_DECISIONS)[number])) {
      return "That decision is not one an employer can record.";
    }
    const interviewed = Boolean(current.interview_date);
    const attended = current.status === "interview_scheduled" || current.status === "attended" ||
      current.pipeline_stage === "interview_scheduled" || current.pipeline_stage === "attended";
    if (next.outcome_code === "no_show" && !interviewed) {
      return "A no-show needs an interview that was actually booked.";
    }
    if (next.outcome_code === "passed_backup" && !attended) {
      return "A backup decision comes after the interview, not before it.";
    }
  }

  if (next.status !== undefined) {
    const allowedStatuses = ["shortlisted", "rejected", "hired"];
    if (!allowedStatuses.includes(next.status)) {
      return "That status is not one an employer can set.";
    }
    // "hired" is only reachable through a hire decision, never by writing the
    // status directly, so the billing and reveal paths cannot be skipped.
    if (next.status === "hired" && next.outcome_code !== "passed_offer" && next.outcome_code !== "passed_alt_account") {
      return "Mark a candidate hired through the hire decision, not by changing the status.";
    }
    if (current.status === "rejected" && next.status === "shortlisted") {
      return "This candidate was already turned down. Only QuickHire can reopen that.";
    }
  }

  return null;
}

// Contact details belong to QuickHire until the candidate is hired. A field that
// is hidden in the interface but still in the JSON is not hidden.
function forEmployer(row: any): any {
  if (!row || row.status === "hired") return row;
  return { ...row, email: null, phone: null, contact_hidden: true };
}

async function resolveAuthenticatedActor(req: any, supabase: any) {
  const authHeader = req.headers?.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;

  const { data: userRes, error } = await supabase.auth.getUser(token);
  if (error || !userRes?.user) return null;

  const user = userRes.user;

  // Check if QuickHire Ops Admin
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();

  const isAdmin = Boolean(roleRow) || user.app_metadata?.role === "admin";

  // Check if linked Employer record exists
  const { data: employerRow } = await supabase
    .from("employers")
    .select("*")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return {
    user,
    isAdmin,
    employer: employerRow || null,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  // The employer workspace is live data: a cached copy makes an action look
  // like it did nothing until the page is reloaded.
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  res.setHeader("Cache-Control", "private, no-store");
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false },
  });

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (body?.action === "register_employer") {
      return res.status(403).json({ error: "Self-service employer signup is not available. QuickHire creates employer accounts." });
    }
  }

  // All other GET and POST routes require authenticated Employer or Admin JWT
  const actor = await resolveAuthenticatedActor(req, supabase);
  if (!actor || (!actor.isAdmin && !actor.employer)) {
    return res.status(401).json({
      error: "Unauthorized. Please sign in with your employer account.",
      requiresAuth: true,
    });
  }

  // ── GET: Scoped Company Workspace Data ──
  if (req.method === "GET") {
    try {
      const requestedCompany = ((req.query.company as string) || "all").trim();

      // Admin-only company switcher. An employer never sees the other companies on the platform.
      let companies: string[] = [];
      if (actor.isAdmin) {
        const { data: allOfferCompanies } = await supabase.from("offers").select("company");
        companies = Array.from(
          new Set((allOfferCompanies ?? []).map((o: { company: string }) => o.company).filter(Boolean))
        ).sort();
      }

      // Employers see only offers explicitly linked to their profile.
      let offers: any[] = [];
      if (!actor.isAdmin && actor.employer) {
        offers = await fetchEmployerOffers(supabase, actor.employer);
      } else if (actor.isAdmin && requestedCompany.toLowerCase() !== "all" && requestedCompany) {
        const { data: offersData } = await supabase
          .from("offers")
          .select("*")
          .ilike("company", `%${requestedCompany}%`)
          .order("created_at", { ascending: false });
        offers = offersData ?? [];
      } else {
        const { data: offersData } = await supabase
          .from("offers")
          .select("*")
          .order("created_at", { ascending: false });
        offers = offersData ?? [];
      }
      const scopedOfferIds = offers.map((o: { id: string }) => o.id);

      let allCandidates: any[] = [];
      if (scopedOfferIds.length > 0 || (actor.isAdmin && requestedCompany.toLowerCase() === "all")) {
        let appsQuery = supabase
          .from("applications")
          .select(
            `id, offer_id, full_name, email, phone, status, created_at, english_level,
            scoring_status, english_score, comm_score, exp_score, total_score, ai_notes, ai_reason,
            age, location, grad_status, experience_years, salary_expectation,
            cv_path, cv_data, voice_notes, transcripts,
            interview_date, interview_time, interview_site, interview_address,
            interview_maps_link, interview_bus_point, interview_bus_time,
            interview_attendance, interview_notes, wave_tag, outcome_code, outcome_notes,
            pipeline_stage, referral_code, referred_by, answers,
            billing_status, placement_fee, gate_pass_code, candidate_confirmed_at, checked_in_at, updated_at,
            offer:offers(id, title, slug, company, location, salary_text, category, language, employer_id)`
          );

        if (!actor.isAdmin || (requestedCompany.toLowerCase() !== "all" && requestedCompany)) {
          appsQuery = appsQuery.in("offer_id", scopedOfferIds);
        }

        const { data: rawApps, error } = await appsQuery.order("created_at", { ascending: false });
        if (error) {
          console.error("[QuickHire Employer API] Supabase query error:", error);
        }

        allCandidates = await Promise.all((rawApps ?? []).map(async (r: any) => {
          const rowOffer = Array.isArray(r.offer) ? r.offer[0] || null : r.offer || null;
          const rowFee = calculateAgencyPlacementFee(
            rowOffer?.title || "Customer Operations",
            rowOffer?.language || r.english_level
          );
          const row: any = {
            ...r,
            voice_notes: await signVoiceNotes(supabase, r.id, r.voice_notes),
            cv_path: await signCvUrl(supabase, r.cv_path),
            cv_data: r.cv_data ?? null,
            offer: rowOffer,
            placement_fee_egp: r.placement_fee || rowFee.fee,
            fee_tier: rowFee.tier,
          };
          // Contact details are admin-only. An employer reviews the CV, the voice
          // note and the answers; how to reach the person stays with QuickHire.
          // Stripped here, on the server, because a field that is merely hidden in
          // the interface still arrives in the JSON.
          if (!actor.isAdmin) return forEmployer(row);
          return row;
        }));
      }

      const totalCandidates = allCandidates.length;
      const scheduledCount = allCandidates.filter((c) => Boolean(c.interview_date)).length;
      const hiredCount = allCandidates.filter(
        (c) => c.status === "hired" || c.outcome_code?.startsWith("passed")
      ).length;
      const backupCount = allCandidates.filter(
        (c) => c.outcome_code === "passed_backup" || c.status === "shortlisted"
      ).length;
      const pendingCount = allCandidates.filter(
        (c) => !c.outcome_code && c.status !== "rejected" && c.status !== "hired"
      ).length;

      const waveSet = new Set<string>();
      allCandidates.forEach((c) => {
        if (c.wave_tag) waveSet.add(c.wave_tag);
      });
      const waves = Array.from(waveSet).sort();

      const placements = allCandidates
        .filter((c) => c.status === "hired" || c.outcome_code === "passed_offer")
        .map((c) => {
          const feeInfo = calculateAgencyPlacementFee(
            c.offer?.title || "Customer Operations",
            c.offer?.language || c.english_level
          );
          return {
            candidateId: c.id,
            candidateName: c.full_name,
            candidatePhone: c.phone,
            candidateEmail: c.email,
            offerTitle: c.offer?.title || "Customer Specialist",
            company: c.offer?.company || actor.employer?.company_name || requestedCompany,
            language: c.offer?.language || "English",
            hiredDate: c.created_at,
            waveTag: c.wave_tag || "Direct Wave",
            placementFeeEgp: c.placement_fee || feeInfo.fee,
            feeTier: feeInfo.tier,
            billingStatus: c.billing_status || "pending_signoff",
            outcomeNotes: c.outcome_notes,
          };
        });

      const totalBillableEgp = placements.reduce((sum, p) => sum + p.placementFeeEgp, 0);
      const approvedCount = placements.filter(
        (p) => p.billingStatus === "approved" || p.billingStatus === "invoiced"
      ).length;

      return res.status(200).json({
        ok: true,
        actorRole: actor.isAdmin ? "admin" : "employer",
        employer: actor.employer,
        company: actor.isAdmin ? requestedCompany : actor.employer?.company_name,
        companies,
        metrics: {
          totalCandidates,
          scheduledCount,
          hiredCount,
          backupCount,
          pendingCount,
          totalPlacementsCount: placements.length,
          totalBillableEgp,
          approvedPlacementsCount: approvedCount,
        },
        candidates: allCandidates,
        offers,
        waves,
        placements,
      });
    } catch (err: any) {
      console.error("[QuickHire Employer API] Exception:", err);
      return res.status(500).json({ error: err.message || "Failed to load employer workspace" });
    }
  }

  // ── POST: Employer Actions (Post Job, Candidate Decisions, Billing Sign-off) ──
  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { action, id, outcome_code, outcome_notes, status, attendance } = body || {};

      // Action 1: Post a New Job Offer
      if (action === "post_job") {
        const {
          title,
          category,
          language,
          salary_text,
          salary_min,
          location,
          shift_type,
          summary,
          description,
          requirements,
          benefits,
          voice_prompt,
        } = body;

        if (!title?.trim() || !salary_text?.trim() || !location?.trim()) {
          return res.status(400).json({ error: "Job title, salary package, and location are required." });
        }

        const companyName =
          actor.employer?.company_name || (actor.isAdmin && body.company?.trim()) || "QuickHire Partner";
        const baseSlug = slugify(`${title}-${companyName}`);
        const uniqueSlug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;

        const reqsArray = Array.isArray(requirements)
          ? requirements
          : typeof requirements === "string"
            ? requirements.split("\n").map((s: string) => s.trim()).filter(Boolean)
            : ["Fluent communication skills", "Customer-focused mindset"];

        const benefitsArray = Array.isArray(benefits)
          ? benefits
          : typeof benefits === "string"
            ? benefits.split("\n").map((s: string) => s.trim()).filter(Boolean)
            : ["Social & medical insurance", "Paid training"];

        const { data: newOffer, error: offerErr } = await supabase
          .from("offers")
          .insert({
            slug: uniqueSlug,
            title: title.trim(),
            company: companyName,
            employer_id: actor.employer?.id || null,
            category: category || "Customer Support",
            language: language || "English",
            salary_text: salary_text.trim(),
            salary_min: salary_min ? Number(salary_min) : null,
            location: location.trim(),
            shift_type: shift_type || "Rotational Shifts",
            summary:
              summary?.trim() ||
              `${companyName} is hiring ${title.trim()} in ${location.trim()}. Package: ${salary_text.trim()}.`,
            description:
              description?.trim() ||
              `${companyName} is seeking qualified candidates for ${title.trim()} in ${location.trim()}.`,
            requirements: reqsArray,
            benefits: benefitsArray,
            form_schema: {
              voice_notes: [
                {
                  lang: language || "English",
                  prompt:
                    voice_prompt?.trim() ||
                    `Introduce yourself in ${language || "English"} and explain your experience relevant to ${title.trim()} in 45–60 seconds.`,
                },
              ],
            },
            hr_phone: actor.employer?.hr_phone || null,
            status: "active",
            featured: false,
          })
          .select()
          .single();

        if (offerErr) {
          return res.status(500).json({ error: offerErr.message });
        }

        const feeInfo = calculateAgencyPlacementFee(title, language);
        return res.status(200).json({
          ok: true,
          offer: newOffer,
          feeInfo,
          publicPath: `/offers/${newOffer.slug}`,
          message: `Job "${title.trim()}" is live. Fixed fee upon hire: ${feeInfo.fee.toLocaleString()} EGP.`,
        });
      }

      // Action 4: Update the employer's own company profile
      if (action === "update_employer_profile") {
        if (!actor.employer) {
          return res.status(403).json({ error: "Only an employer account can update a company profile." });
        }
        const patch: Record<string, string | null> = {};
        if (typeof body.company_name === "string" && body.company_name.trim()) {
          patch.company_name = body.company_name.trim();
        }
        if (typeof body.contact_email === "string" && body.contact_email.trim()) {
          patch.contact_email = body.contact_email.trim().toLowerCase();
        }
        if (typeof body.hr_phone === "string") {
          patch.hr_phone = body.hr_phone.trim() || null;
        }
        if (Object.keys(patch).length === 0) {
          return res.status(400).json({ error: "Nothing to update." });
        }

        const { data: updated, error } = await supabase
          .from("employers")
          .update(patch)
          .eq("id", actor.employer.id)
          .select()
          .maybeSingle();

        if (error) {
          const duplicate = /duplicate key|unique/i.test(error.message || "");
          return res.status(duplicate ? 409 : 500).json({
            error: duplicate
              ? "Another employer already uses that company name."
              : error.message,
          });
        }

        // Keep the company name on this employer's roles in step with the profile.
        if (patch.company_name && patch.company_name !== actor.employer.company_name) {
          await supabase
            .from("offers")
            .update({ company: patch.company_name })
            .eq("employer_id", actor.employer.id);
        }

        return res.status(200).json({ ok: true, employer: updated, message: "Company profile updated." });
      }

      // Sending a stage message is its own action, on purpose: the app never
      // mails a candidate because somebody changed a status. The person who made
      // the change is asked first, in one line, and this is what their yes calls.
      if (body.action === "send_stage_email") {
        const applicationId = String(body.application_id || "").trim();
        const kind = String(body.kind || "").trim();
        if (!applicationId || !["interview", "offer", "rejection"].includes(kind)) {
          return res.status(400).json({ error: "Choose which message to send." });
        }
        const { data: row, error: readErr } = await supabase
          .from("applications")
          .select("id, offer_id, full_name, email, interview_date, interview_time, interview_site, interview_address, gate_pass_code, interview_maps_link, offer:offers(title, company, salary_text, location)")
          .eq("id", applicationId)
          .maybeSingle();
        if (readErr) return res.status(500).json({ error: readErr.message });
        if (!row) return res.status(404).json({ error: "That candidate is no longer here." });
        if (!actor.isAdmin) {
          const mine = actor.employer
            ? (await fetchEmployerOffers(supabase, actor.employer)).map((o: { id: string }) => o.id)
            : [];
          if (!row.offer_id || !mine.includes(row.offer_id)) {
            return res.status(403).json({ error: "That candidate is outside your company scope." });
          }
        }
        if (!row?.email) return res.status(409).json({ error: "That candidate has no email address on record." });
        if (kind === "interview" && !row.interview_date) {
          return res.status(409).json({ error: "Book the interview first, then send the invitation." });
        }
        const offerRow = Array.isArray(row.offer) ? row.offer[0] : row.offer;
        const built =
          kind === "interview"
            ? interviewInvitationEmail({
                fullName: row.full_name,
                roleTitle: offerRow?.title || "the role",
                company: offerRow?.company || "",
                date: row.interview_date || "",
                time: row.interview_time || "",
                site: row.interview_site || "",
                address: row.interview_address || "",
                gatePass: row.gate_pass_code || "",
                applicationId: row.id,
                mapsUrl: row.interview_maps_link || null,
              })
            : kind === "offer"
              ? offerExtendedEmail({
                  fullName: row.full_name,
                  roleTitle: offerRow?.title || "the role",
                  company: offerRow?.company || "",
                  salaryText: offerRow?.salary_text || "",
                  location: offerRow?.location || "",
                  applicationId: row.id,
                })
              : applicationRejectedEmail({
                  fullName: row.full_name,
                  roleTitle: offerRow?.title || "the role",
                  company: offerRow?.company || "",
                });
        if (body.preview === true) {
          return res.status(200).json({ ok: true, previewOnly: true, subject: built.subject, preview: built.text });
        }
        const sent = await sendEmail({ to: row.email, ...built });
        if (!sent.ok && !sent.skipped) {
          return res.status(502).json({ error: "The message could not be sent. Try again in a minute." });
        }
        return res.status(200).json({ ok: true, sent: sent.ok, subject: built.subject, preview: built.text.slice(0, 400) });
      }

      // ── Hire ledger ────────────────────────────────────────────────────────
      // Money only, admin only. A charge is raised once, when a candidate is
      // hired, carrying the price that was in force that day. Payments are rows,
      // never edits, so a correction is visible rather than silent.
      if (body.action === "ledger_summary") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Only a QuickHire admin can read the ledger." });
        const CHARGE_FIELDS =
          "id, application_id, employer_id, company_name, currency, amount_minor, paid_minor, outstanding_minor, status, charged_on, age_days, started_on, commission_category, payout_terms_days, payout_expected_on, payout_expected_by, payout_note, payout_state";
        let charges: any[] | null = null;
        let needsMigration = false;
        const first = await supabase
          .from("hire_charge_status")
          .select(CHARGE_FIELDS)
          .order("charged_on", { ascending: true });
        if (first.error) {
          // The commission SQL has not been run on this database yet. Read the
          // ledger as it was and say so, rather than failing the whole page.
          const plain = await supabase
            .from("hire_charge_status")
            .select("id, application_id, employer_id, company_name, currency, amount_minor, paid_minor, outstanding_minor, status, charged_on, age_days")
            .order("charged_on", { ascending: true });
          if (plain.error) return res.status(500).json({ error: plain.error.message });
          charges = plain.data;
          needsMigration = true;
        } else {
          charges = first.data;
        }

        // Who the hire was, so a line reads as a person and a role rather than a
        // company and a number.
        const appIds = [...new Set((charges ?? []).map((c: any) => c.application_id).filter(Boolean))];
        const people = new Map<string, { full_name: string; role: string }>();
        if (appIds.length > 0) {
          const { data: apps } = await supabase
            .from("applications")
            .select("id, full_name, offer:offers(title)")
            .in("id", appIds);
          for (const a of (apps ?? []) as any[]) {
            const offer = Array.isArray(a.offer) ? a.offer[0] : a.offer;
            people.set(a.id, { full_name: a.full_name || "", role: offer?.title || "" });
          }
        }

        const byCompany = new Map<string, any>();
        let billed = 0, received = 0, outstanding = 0;
        const monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);
        let billedThisMonth = 0;
        // The two numbers that make a late commission visible: what is due to
        // land in the next 30 days, and what should have landed and has not.
        let landingIn30 = 0;
        let overdue = 0;
        let overdueCount = 0;
        let unpricedCount = 0;
        const horizon = new Date();
        horizon.setDate(horizon.getDate() + 30);
        const horizonKey = horizon.toISOString().slice(0, 10);

        const rows = (charges ?? []).map((c: any) => {
          const person = people.get(c.application_id);
          if (c.status === "unpriced") unpricedCount += 1;
          if (c.outstanding_minor > 0 && c.payout_expected_on) {
            if (c.payout_expected_on <= horizonKey) landingIn30 += c.outstanding_minor;
            if (c.payout_expected_on < new Date().toISOString().slice(0, 10)) {
              overdue += c.outstanding_minor;
              overdueCount += 1;
            }
          }
          return {
            ...c,
            candidate_name: person?.full_name || "",
            role_title: person?.role || "",
          };
        });

        for (const c of rows) {
          const key = c.company_name || "Unknown company";
          const row = byCompany.get(key) || {
            company: key,
            employer_id: c.employer_id,
            currency: c.currency,
            billed_minor: 0,
            received_minor: 0,
            outstanding_minor: 0,
            charges: 0,
            oldest_unpaid_days: 0,
          };
          row.billed_minor += c.amount_minor;
          row.received_minor += c.paid_minor;
          row.outstanding_minor += c.outstanding_minor;
          row.charges += 1;
          if (c.outstanding_minor > 0) {
            row.oldest_unpaid_days = Math.max(row.oldest_unpaid_days, c.age_days || 0);
          }
          byCompany.set(key, row);
          billed += c.amount_minor;
          received += c.paid_minor;
          outstanding += c.outstanding_minor;
          if (new Date(c.charged_on) >= monthStart) billedThisMonth += c.amount_minor;
        }

        const companies = [...byCompany.values()].sort((a, b) => {
          if (b.outstanding_minor !== a.outstanding_minor) return b.outstanding_minor - a.outstanding_minor;
          return b.oldest_unpaid_days - a.oldest_unpaid_days;
        });

        return res.status(200).json({
          ok: true,
          needs_migration: needsMigration,
          currency: rows[0]?.currency || "EGP",
          totals: {
            billed_minor: billed,
            received_minor: received,
            outstanding_minor: outstanding,
            billed_this_month_minor: billedThisMonth,
            landing_in_30_minor: landingIn30,
            overdue_minor: overdue,
            overdue_count: overdueCount,
            unpriced_count: unpricedCount,
            hires: rows.length,
          },
          companies,
          charges: rows,
        });
      }

      if (body.action === "ledger_record_payment") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Only a QuickHire admin can record a payment." });
        const chargeId = String(body.charge_id || "").trim();
        const amount = Number(body.amount_minor);
        if (!chargeId) return res.status(400).json({ error: "Choose the charge this payment belongs to." });
        if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: "Enter the amount received, in piastres, above zero." });
        const { data: charge } = await supabase
          .from("hire_charge_status")
          .select("id, amount_minor, outstanding_minor")
          .eq("id", chargeId)
          .maybeSingle();
        if (!charge) return res.status(404).json({ error: "That charge is not on the ledger." });
        if (charge.amount_minor === 0) {
          return res.status(409).json({
            error: "This hire has no rate yet, so there is nothing to pay against. Set the commission on the rate card first, then record what lands.",
          });
        }
        if (amount > charge.outstanding_minor) {
          return res.status(409).json({
            error: `That is more than the ${(charge.outstanding_minor / 100).toLocaleString()} still outstanding. Record the amount actually received.`,
          });
        }
        const { error: payErr } = await supabase.from("billing_payments").insert({
          charge_id: chargeId,
          amount_minor: Math.round(amount),
          paid_on: body.paid_on ? String(body.paid_on) : new Date().toISOString().slice(0, 10),
          reference: body.reference ? String(body.reference).slice(0, 200) : null,
          recorded_by: actor.user?.id ?? null,
        });
        if (payErr) return res.status(500).json({ error: payErr.message });
        return res.status(200).json({ ok: true });
      }

      if (body.action === "ledger_list_prices") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Admins only." });
        const { data, error } = await supabase
          .from("billing_prices")
          .select("id, employer_id, amount_minor, currency, effective_from, note")
          .order("effective_from", { ascending: false })
          .limit(20);
        if (error) return res.status(500).json({ error: error.message });
        return res.status(200).json({ ok: true, prices: data ?? [] });
      }

      if (body.action === "ledger_delete_price") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Admins only." });
        const priceId = String(body.price_id || "").trim();
        if (!priceId) return res.status(400).json({ error: "Choose the price to remove." });
        const { error } = await supabase.from("billing_prices").delete().eq("id", priceId);
        if (error) return res.status(500).json({ error: error.message });
        return res.status(200).json({ ok: true });
      }

      if (body.action === "ledger_delete_charge") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Only a QuickHire admin can remove a charge." });
        const chargeId = String(body.charge_id || "").trim();
        if (!chargeId) return res.status(400).json({ error: "Choose the charge to remove." });
        const { data: payments } = await supabase
          .from("billing_payments")
          .select("id")
          .eq("charge_id", chargeId);
        if ((payments ?? []).length > 0 && body.cascade !== true) {
          return res.status(409).json({
            error: `That charge already has ${payments!.length} payment(s) recorded. Confirm the full removal if it was raised in error.`,
          });
        }
        if ((payments ?? []).length > 0) {
          const { error: payErr } = await supabase.from("billing_payments").delete().eq("charge_id", chargeId);
          if (payErr) return res.status(500).json({ error: payErr.message });
        }
        const { error: chargeErr } = await supabase.from("hire_charges").delete().eq("id", chargeId);
        if (chargeErr) return res.status(500).json({ error: chargeErr.message });
        return res.status(200).json({ ok: true, removed_payments: (payments ?? []).length });
      }

      if (body.action === "ledger_set_price") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Only a QuickHire admin can set a price." });
        const amount = Number(body.amount_minor);
        if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ error: "Enter the fee in piastres." });
        const { error: priceErr } = await supabase.from("billing_prices").insert({
          employer_id: body.employer_id ? String(body.employer_id) : null,
          amount_minor: Math.round(amount),
          currency: body.currency ? String(body.currency).slice(0, 3) : "EGP",
          note: body.note ? String(body.note).slice(0, 200) : null,
        });
        if (priceErr) return res.status(500).json({ error: priceErr.message });
        return res.status(200).json({ ok: true });
      }

      // The rate card: what each offer pays QuickHire, and when. Read here rather
      // than in the browser because public.offers is world-readable and the
      // commission is not.
      if (body.action === "ledger_commissions") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Admins only." });
        const { data: offers, error: offerErr } = await supabase
          .from("offers")
          .select("id, slug, title, company, language, status, commission:offer_commissions(amount_minor, currency, category, terms_days, sheet_row)")
          .order("company", { ascending: true })
          .order("title", { ascending: true });
        if (offerErr) {
          // No commission table yet: show the offers with no rate and say why,
          // so the page points at the SQL instead of failing.
          const plain = await supabase
            .from("offers")
            .select("id, slug, title, company, language, status")
            .order("company", { ascending: true })
            .order("title", { ascending: true });
          if (plain.error) return res.status(500).json({ error: plain.error.message });
          return res.status(200).json({
            ok: true,
            needs_migration: true,
            rates: (plain.data ?? []).map((o: any) => ({
              offer_id: o.id, slug: o.slug, title: o.title, company: o.company, language: o.language, status: o.status,
              amount_minor: null, currency: "EGP", category: null, terms_days: null, sheet_row: null,
            })),
          });
        }
        const rates = (offers ?? []).map((o: any) => {
          const c = Array.isArray(o.commission) ? o.commission[0] : o.commission;
          return {
            offer_id: o.id,
            slug: o.slug,
            title: o.title,
            company: o.company,
            language: o.language,
            status: o.status,
            amount_minor: c?.amount_minor ?? null,
            currency: c?.currency ?? "EGP",
            category: c?.category ?? null,
            terms_days: c?.terms_days ?? null,
            sheet_row: c?.sheet_row ?? null,
          };
        });
        return res.status(200).json({ ok: true, rates });
      }

      // Set or change the rate on one offer. A hire already charged keeps the
      // amount it was charged at; only a hire still sitting at nothing picks the
      // new rate up, which is the case this action exists for.
      if (body.action === "ledger_set_commission") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Only a QuickHire admin can set a commission." });
        const offerId = String(body.offer_id || "").trim();
        const amount = Number(body.amount_minor);
        const category = String(body.category || "").trim();
        const terms = Number(body.terms_days);
        if (!offerId) return res.status(400).json({ error: "Choose the offer this rate belongs to." });
        if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ error: "Enter the commission in piastres." });
        if (!["CS", "Telesales"].includes(category)) return res.status(400).json({ error: "Choose CS or Telesales." });
        if (!Number.isFinite(terms) || terms < 0) return res.status(400).json({ error: "Enter the wait in days, for example 30." });

        const { data: offerRow } = await supabase.from("offers").select("id").eq("id", offerId).maybeSingle();
        if (!offerRow) return res.status(404).json({ error: "That offer is no longer here." });

        const { error: upsertErr } = await supabase.from("offer_commissions").upsert({
          offer_id: offerId,
          amount_minor: Math.round(amount),
          category,
          terms_days: Math.round(terms),
          sheet_row: body.sheet_row ? String(body.sheet_row).slice(0, 120) : "set by hand",
          updated_at: new Date().toISOString(),
        }, { onConflict: "offer_id" });
        if (upsertErr) return res.status(500).json({ error: upsertErr.message });

        // A hire charged at nothing because the rate was missing gets priced now.
        const { data: repriced } = await supabase
          .from("hire_charges")
          .update({
            amount_minor: Math.round(amount),
            commission_category: category,
            payout_terms_days: Math.round(terms),
            price_note: "Commission set on the rate card",
          })
          .eq("offer_id", offerId)
          .eq("amount_minor", 0)
          .select("id");

        return res.status(200).json({ ok: true, repriced_charges: (repriced ?? []).length });
      }

      // The date a candidate actually starts. It is what the payout rule counts
      // from, so it is editable: the hire date is only a stand-in for it.
      if (body.action === "ledger_set_start_date") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Only a QuickHire admin can change a start date." });
        const chargeId = String(body.charge_id || "").trim();
        const startedOn = String(body.started_on || "").trim();
        if (!chargeId) return res.status(400).json({ error: "Choose the hire." });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(startedOn)) return res.status(400).json({ error: "Enter the start date as a date." });
        const { data: charge } = await supabase
          .from("hire_charges")
          .select("id")
          .eq("id", chargeId)
          .maybeSingle();
        if (!charge) return res.status(404).json({ error: "That hire is not on the ledger." });
        const { error: startErr } = await supabase
          .from("hire_charges")
          .update({ started_on: startedOn })
          .eq("id", chargeId);
        if (startErr) return res.status(500).json({ error: startErr.message });
        return res.status(200).json({ ok: true });
      }
      // Admin: try the newsletter write path and report the raw reason, so a
      // provider or schema problem is visible instead of a generic message.
      if (body.action === "newsletter_diagnose") {
        if (!actor.isAdmin) return res.status(403).json({ error: "Admins only." });
        const address = String(body.email || "diagnose@example.com").trim().toLowerCase();
        const ensured = await newsletterEnsurePending(supabase, address, "diagnose");
        return res.status(200).json({
          ok: ensured.ok,
          token: ensured.token ?? null,
          error: ensured.error ?? null,
        });
      }

      // Admin: the subscriber list, for sending an issue and for proving the
      // opt-in actually wrote what the page said it did.
      if (body.action === "newsletter_stats") {
        if (!actor.isAdmin) {
          return res.status(403).json({ error: "Only a QuickHire admin can read the list." });
        }
        const { data: rows, error } = await supabase
          .from("newsletter_subscribers")
          .select("email, status, source, created_at, confirmed_at, unsubscribed_at")
          .order("updated_at", { ascending: false })
          .limit(20);
        if (error) return res.status(500).json({ error: error.message });
        const counts: Record<string, number> = {};
        for (const row of rows ?? []) counts[row.status] = (counts[row.status] || 0) + 1;
        return res.status(200).json({ ok: true, counts, subscribers: rows ?? [] });
      }

      // Admin: send any template to any address, so every message can be proved
      // from inside the app instead of from a terminal.
      if (body.action === "send_test_email") {
        if (!actor.isAdmin) {
          return res.status(403).json({ error: "Only a QuickHire admin can send a test email." });
        }
        const to = String(body.to || "").trim().toLowerCase();
        const template = String(body.template || "confirmation");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
          return res.status(400).json({ error: "Enter a valid address to send the test to." });
        }
        const sample = {
          fullName: "Sayed Shoeip",
          roleTitle: "Customer care representative, English",
          company: "Top BPO Multinational",
          applicationId: "00000000-0000-4000-8000-123456789abc",
          reference: "REF-SAMPLE-0001",
          date: "Tuesday 16 December",
          time: "11:30",
          site: "Smart Village",
          address: "Building B4, Smart Village, 6th of October",
          gatePass: "QH-SAMPLE0001",
          salaryText: "EGP 18,000 per month, net",
          location: "Cairo - Maadi",
          count: 1,
          candidateName: "Sayed Shoeip",
          email: to,
        };
        const built =
          template === "interview" ? interviewInvitationEmail(sample)
          : template === "rejection" ? applicationRejectedEmail(sample)
          : template === "offer" ? offerExtendedEmail(sample)
          : template === "employer_alert" ? employerNewApplicationEmail(sample)
          : candidateConfirmationEmail(sample);
        const result = await sendEmail({ to, ...built });
        return res.status(result.ok ? 200 : 502).json({
          ok: result.ok,
          id: result.id ?? null,
          error: result.error ?? null,
          skipped: result.skipped ?? false,
          subject: built.subject,
          preview: built.text.slice(0, 600),
        });
      }

      // Action 5: Open or close one of the employer's own roles
      // Admin: create an employer account + company in one step
      if (body.action === "create_employer") {
        if (!actor.isAdmin) {
          return res.status(403).json({ error: "Only a QuickHire admin can create employer accounts." });
        }
        const companyName = String(body.company_name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const contactName = String(body.contact_name || "").trim();
        const password = String(body.password || "").trim();
        if (!companyName || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          return res.status(400).json({ error: "Company name and a valid work email are required." });
        }
        if (password.length < 10) {
          return res.status(400).json({ error: "Set a temporary password of at least 10 characters." });
        }

        const { data: created, error: authErr } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { company_name: companyName, contact_name: contactName || null },
        });
        if (authErr || !created?.user) {
          const duplicate = /already|exists|registered/i.test(authErr?.message || "");
          return res.status(duplicate ? 409 : 500).json({
            error: duplicate ? "An account with that email already exists." : authErr?.message || "Could not create the account.",
          });
        }

        const { data: employerRow, error: rowErr } = await supabase
          .from("employers")
          .insert({
            auth_user_id: created.user.id,
            company_name: companyName,
            slug:
              companyName
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "")
                .slice(0, 60) + `-${created.user.id.slice(0, 6)}`,
          })
          .select()
          .maybeSingle();

        if (rowErr) {
          await supabase.auth.admin.deleteUser(created.user.id).catch(() => undefined);
          return res.status(500).json({ error: rowErr.message });
        }

        return res.status(200).json({
          ok: true,
          employer: employerRow,
          email,
          message: `Employer account created for ${companyName}.`,
        });
      }

      // Admin: remove an employer account created in error (and their login)
      // Every employer account, with what removing it would take with it.
      if (body.action === "list_employers") {
        if (!actor.isAdmin) {
          return res.status(403).json({ error: "Only a QuickHire admin can list employer accounts." });
        }
        const { data: rows, error: listErr } = await supabase
          .from("employers")
          .select("id, company_name, auth_user_id, created_at")
          .order("created_at", { ascending: false });
        if (listErr) return res.status(500).json({ error: listErr.message });

        const employers = await Promise.all((rows ?? []).map(async (e: any) => {
          const { data: offerRows } = await supabase.from("offers").select("id, status").eq("employer_id", e.id);
          const offerIds = (offerRows ?? []).map((o: any) => o.id);
          let applicationCount = 0;
          if (offerIds.length) {
            const { count } = await supabase
              .from("applications")
              .select("id", { count: "exact", head: true })
              .in("offer_id", offerIds);
            applicationCount = count ?? 0;
          }
          let email: string | null = null;
          if (e.auth_user_id) {
            const { data: userRes } = await supabase.auth.admin.getUserById(e.auth_user_id);
            email = userRes?.user?.email ?? null;
          }
          return {
            id: e.id,
            company_name: e.company_name,
            contact_name: null as string | null,
            email,
            created_at: e.created_at ?? null,
            roles: offerIds.length,
            liveRoles: (offerRows ?? []).filter((o: any) => o.status === "active").length,
            applications: applicationCount,
          };
        }));

        return res.status(200).json({ ok: true, employers });
      }

      if (body.action === "delete_employer") {
        if (!actor.isAdmin) {
          return res.status(403).json({ error: "Only a QuickHire admin can remove employer accounts." });
        }
        const employerId = String(body.employer_id || "").trim();
        if (!employerId) return res.status(400).json({ error: "Missing employer_id" });
        const cascade = body.cascade === true;

        const { data: row } = await supabase
          .from("employers")
          .select("id, auth_user_id, company_name")
          .eq("id", employerId)
          .maybeSingle();
        if (!row) return res.status(404).json({ error: "Employer not found." });

        const { data: offerRows } = await supabase.from("offers").select("id").eq("employer_id", employerId);
        const offerIds = (offerRows ?? []).map((o: any) => o.id);
        if (offerIds.length && !cascade) {
          return res.status(409).json({
            error: `That employer still owns ${offerIds.length} role(s). Confirm the full removal to delete them with the account.`,
          });
        }

        const { data: appRows } = offerIds.length
          ? await supabase.from("applications").select("id, cv_path, voice_notes").in("offer_id", offerIds)
          : { data: [] as any[] };
        const applications = appRows ?? [];

        // Files first: a failed row delete must not orphan a CV or voice note.
        const assets = await removeApplicationAssets(supabase, applications);

        if (applications.length) {
          const { error: appErr } = await supabase
            .from("applications")
            .delete()
            .in("id", applications.map((a: any) => a.id));
          if (appErr) return res.status(500).json({ error: `Could not delete applications: ${appErr.message}` });
        }
        if (offerIds.length) {
          const { error: offerErr } = await supabase.from("offers").delete().in("id", offerIds);
          if (offerErr) return res.status(500).json({ error: `Could not delete roles: ${offerErr.message}` });
        }
        const { error: delRowErr } = await supabase.from("employers").delete().eq("id", employerId);
        if (delRowErr) return res.status(500).json({ error: delRowErr.message });
        if (row.auth_user_id) {
          const { error: authErr } = await supabase.auth.admin.deleteUser(row.auth_user_id);
          if (authErr) {
            return res.status(200).json({
              ok: true,
              removed: row.company_name,
              warning: `Company and roles removed, but the sign-in account could not be deleted: ${authErr.message}`,
            });
          }
        }
        return res.status(200).json({
          ok: true,
          removed: row.company_name,
          deleted: { roles: offerIds.length, applications: applications.length, assets },
        });
      }

      if (action === "set_offer_status") {
        const offerId = body.offer_id as string;
        const nextStatus = body.status as string;
        const allowedStatuses = ["active", "on_hold", "closed"];
        if (!offerId || !allowedStatuses.includes(nextStatus)) {
          return res.status(400).json({ error: "offer_id and a status of active, on_hold or closed are required." });
        }
        if (!actor.isAdmin) {
          if (!actor.employer) {
            return res.status(403).json({ error: "Only an employer account can change a role." });
          }
          const ownOffers = await fetchEmployerOffers(supabase, actor.employer);
          if (!ownOffers.some((o: { id: string }) => o.id === offerId)) {
            return res.status(403).json({ error: "That role does not belong to your company." });
          }
        }

        const { data: updatedOffer, error } = await supabase
          .from("offers")
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq("id", offerId)
          .select()
          .maybeSingle();

        if (error) {
          return res.status(500).json({ error: error.message });
        }

        return res.status(200).json({
          ok: true,
          offer: updatedOffer,
          message:
            nextStatus === "closed"
              ? "Role closed. It is no longer on the public job board; candidates who already applied stay in your pipeline."
              : nextStatus === "on_hold"
                ? "Role paused. It stays on the board marked as on hold."
                : "Role is live again.",
        });
      }

      // Helper to verify candidate belongs to this employer if non-admin
      const verifyOwnership = async (candidateIds: string[]) => {
        if (actor.isAdmin) return true;
        if (!actor.employer) return false;
        const empOffers = await fetchEmployerOffers(supabase, actor.employer);
        const allowedOfferIds = new Set(empOffers.map((o: { id: string }) => o.id));
        const { data: targetApps, error } = await supabase
          .from("applications")
          .select("id, offer_id")
          .in("id", candidateIds);
        return !error && targetApps?.length === new Set(candidateIds).size &&
          targetApps.every((a: { offer_id: string }) => allowedOfferIds.has(a.offer_id));
      };

      // Action 2: Billing Sign-Off
      if (action === "signoff_placements") {
        const candidateIds = body.candidateIds as string[];
        if (!Array.isArray(candidateIds) || candidateIds.length === 0) {
          return res.status(400).json({ error: "Missing candidateIds to sign off" });
        }
        if (!(await verifyOwnership(candidateIds))) {
          return res.status(403).json({ error: "Forbidden: candidate outside your company scope." });
        }

        const { error } = await supabase
          .from("applications")
          .update({
            billing_status: "approved",
            updated_at: new Date().toISOString(),
          })
          .in("id", candidateIds);

        if (error) {
          return res.status(500).json({ error: error.message });
        }

        return res.status(200).json({
          ok: true,
          message: `Approved ${candidateIds.length} candidate placements for corporate monthly invoicing.`,
          signedOffCount: candidateIds.length,
        });
      }

      // Action 2b: Undo a decision made in the last few minutes
      if (body.action === "undo_decision") {
        if (!id) return res.status(400).json({ error: "Missing candidate id" });
        if (!(await verifyOwnership([id]))) {
          return res.status(403).json({ error: "Forbidden: candidate outside your company scope." });
        }
        const { data: current, error: readErr } = await supabase
          .from("applications")
          .select("id, outcome_code, updated_at")
          .eq("id", id)
          .maybeSingle();
        if (readErr) return res.status(500).json({ error: readErr.message });
        if (!current?.outcome_code) {
          return res.status(409).json({ error: "There is no decision to undo on this candidate." });
        }
        const { data: undoState } = await supabase
          .from("applications")
          .select("status")
          .eq("id", id)
          .maybeSingle();
        if (!actor.isAdmin && undoState?.status === "hired") {
          return res.status(409).json({
            error: "This candidate is marked hired, and that is final. Ask QuickHire to correct it if it was a mistake.",
          });
        }
        const decidedAt = current.updated_at ? new Date(current.updated_at).getTime() : 0;
        if (!decidedAt || Date.now() - decidedAt > UNDO_WINDOW_MS) {
          return res.status(409).json({ error: "That decision is older than 15 minutes and can no longer be undone." });
        }
        const nowIso = new Date().toISOString();
        const { data: reverted, error: undoErr } = await supabase
          .from("applications")
          .update({
            outcome_code: null,
            outcome_notes: null,
            status: "applied",
            pipeline_stage: "applied",
            billing_status: null,
            placement_fee: null,
            updated_at: nowIso,
          })
          .eq("id", id)
          .select()
          .maybeSingle();
        if (undoErr) return res.status(500).json({ error: undoErr.message });
        return res.status(200).json({ ok: true, applicant: reverted, undone: true });
      }

      // Action 3: Individual Candidate Decision or Wave Check-In
      if (!id) {
        return res.status(400).json({ error: "Missing candidate id" });
      }
      if (!(await verifyOwnership([id]))) {
        return res.status(403).json({ error: "Forbidden: candidate outside your company scope." });
      }

      const { data: currentRow, error: currentErr } = await supabase
        .from("applications")
        .select("id, status, outcome_code, pipeline_stage, interview_date")
        .eq("id", id)
        .maybeSingle();
      if (currentErr) return res.status(500).json({ error: currentErr.message });
      if (!currentRow) return res.status(404).json({ error: "That candidate is no longer on your pipeline." });

      const transitionError = employerTransitionError(currentRow, {
        status: status !== undefined ? String(status) : undefined,
        outcome_code: outcome_code !== undefined ? (outcome_code as string | null) : undefined,
      });
      if (transitionError) return res.status(409).json({ error: transitionError });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const patch: Record<string, any> = { updated_at: new Date().toISOString() };
      if (attendance !== undefined) {
        patch.interview_attendance = attendance;
        if (attendance === "attended") {
          patch.checked_in_at = new Date().toISOString();
        }
      }
      if (outcome_code !== undefined) {
        patch.outcome_code = outcome_code;
        if (outcome_code === "passed_offer" || outcome_code === "passed_alt_account") {
          patch.status = "hired";
          // The employer extended an offer. The candidate has not accepted it yet.
          patch.pipeline_stage = "offer_extended";
          patch.billing_status = patch.billing_status || "pending_signoff";
        } else if (outcome_code === "passed_backup") {
          patch.status = "shortlisted";
        } else if (outcome_code === "rejected_client" || outcome_code === "no_show") {
          patch.status = "rejected";
          patch.pipeline_stage = "rejected";
        }
      }
      if (status !== undefined) patch.status = status;
      if (outcome_notes !== undefined) patch.outcome_notes = outcome_notes;

      const { data: updated, error } = await supabase
        .from("applications")
        .update(patch)
        .eq("id", id)
        .select()
        .maybeSingle();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      // A hire raises exactly one charge, carrying the price in force today.
      // Nothing here looks the price up later: the amount is copied onto the
      // charge so a future price change cannot rewrite this one.
      if (updated?.status === "hired") {
        try {
          const { data: existingCharge } = await supabase
            .from("hire_charges")
            .select("id")
            .eq("application_id", updated.id)
            .maybeSingle();
          if (!existingCharge) {
            // The hire response does not carry the offer, so read it: the charge
            // needs the company name as it is today and the employer it belongs to.
            let chargeEmployerId = updated.offer?.employer_id ?? actor.employer?.id ?? null;
            let chargeCompany = updated.offer?.company || actor.employer?.company_name || "";
            if (!chargeCompany || !chargeEmployerId) {
              const { data: offerRow } = await supabase
                .from("offers")
                .select("company, employer_id")
                .eq("id", updated.offer_id)
                .maybeSingle();
              chargeCompany = chargeCompany || offerRow?.company || "Unknown company";
              chargeEmployerId = chargeEmployerId || offerRow?.employer_id || null;
            }
            // The Catalyst commission on the offer is what QuickHire actually
            // receives for this hire, so it wins over a hand-set price. The
            // category and the wait are copied too: the trigger on hire_charges
            // turns them into the window the money is expected to land in.
            let commission: any = null;
            if (updated.offer_id) {
              const { data: commissionRow } = await supabase
                .from("offer_commissions")
                .select("amount_minor, currency, category, terms_days, sheet_row")
                .eq("offer_id", updated.offer_id)
                .maybeSingle();
              commission = commissionRow ?? null;
            }

            if (commission) {
              await supabase.from("hire_charges").insert({
                application_id: updated.id,
                employer_id: chargeEmployerId,
                offer_id: updated.offer_id ?? null,
                company_name: chargeCompany,
                amount_minor: commission.amount_minor,
                currency: commission.currency || "EGP",
                charged_on: new Date().toISOString().slice(0, 10),
                commission_category: commission.category,
                payout_terms_days: commission.terms_days,
                price_note: `Commission: ${commission.sheet_row}`,
              });
            } else {
              const { data: priceRows } = await supabase.rpc("price_in_force", {
                p_employer_id: chargeEmployerId,
              });
              const price = Array.isArray(priceRows) ? priceRows[0] : priceRows;
              // A hire with no rate and no price still gets a charge, at nothing,
              // so the hire is visible on the ledger with its rate missing
              // instead of quietly absent.
              await supabase.from("hire_charges").insert({
                application_id: updated.id,
                employer_id: chargeEmployerId,
                offer_id: updated.offer_id ?? null,
                company_name: chargeCompany,
                amount_minor: price?.amount_minor ?? 0,
                currency: price?.currency || "EGP",
                charged_on: new Date().toISOString().slice(0, 10),
                price_note: price?.note ?? "No commission or price on this offer yet",
              });
              if (!price) {
                console.warn("[QuickHire Billing] no commission and no price on this offer; hire charged at nothing");
              }
            }
          }
        } catch (chargeErr) {
          // A hire must never fail because billing did. It is logged and the
          // ledger can be corrected by hand.
          console.error("[QuickHire Billing] charge creation failed:", chargeErr);
        }
      }

      return res.status(200).json({
        ok: true,
        applicant: actor.isAdmin ? updated : forEmployer(updated),
        contact_released: !actor.isAdmin && updated?.status === "hired",
      });
    } catch (err: any) {
      console.error("[QuickHire Employer API] POST Exception:", err);
      return res.status(500).json({ error: err.message || "Failed to process employer action" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

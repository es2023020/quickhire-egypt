import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { createHmac, timingSafeEqual } from "node:crypto";

// ─── rate limiting: generated from api/_ratelimit.ts, do not edit here ───
// Shared rate limiting for the public endpoints. This file is prefixed with an
// underscore so Vercel does not deploy it as a function of its own (the project
// is capped at twelve) while apply.ts and upload.ts can still import it.

type SupabaseLike = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
};

type LimitRule = {
  // What is being counted, e.g. "ip" or "phone".
  scope: string;
  // The value counted, e.g. "203.0.113.9" or "+201234567890".
  value: string;
  // Requests allowed inside one window.
  limit: number;
  // Window length in seconds. Fixed windows: a burst that straddles a boundary
  // can spend two windows' worth, which is why the limits are set with headroom.
  windowSeconds: number;
};

type LimitDecision = { ok: true } | { ok: false; retryAfter: number; message: string };

const TOO_MANY_APPLICATIONS =
  "Too many applications have come from this connection in a short time. Please wait about {minutes} and try again.";
const TOO_MANY_UPLOADS =
  "Too many uploads have come from this connection in a short time. Please wait about {minutes} and try again.";

function describe(seconds: number): string {
  if (seconds <= 90) return "a minute";
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "an hour" : `${hours} hours`;
}

// Vercel puts the real client first in x-forwarded-for. Behind a proxy chain the
// left-most entry is the caller; the rest are hops.
function clientIp(req: any): string {
  const forwarded = String(req?.headers?.["x-forwarded-for"] || "").split(",")[0].trim();
  const candidates = [
    forwarded,
    String(req?.headers?.["cf-connecting-ip"] || "").trim(),
    String(req?.headers?.["x-real-ip"] || "").trim(),
    String(req?.socket?.remoteAddress || "").trim(),
  ];
  for (const value of candidates) {
    if (value) return value.replace(/^::ffff:/, "");
  }
  return "unknown";
}

// Applies every rule. The first rule that is over its limit decides the answer,
// and every counter still moves so one noisy client cannot keep resetting.
async function enforceRateLimits(
  supabase: SupabaseLike,
  rules: LimitRule[],
  messageTemplate: string = TOO_MANY_APPLICATIONS
): Promise<LimitDecision> {
  let blocked: { retryAfter: number } | null = null;

  for (const rule of rules) {
    if (!rule.value || rule.value === "unknown") continue;
    const key = `${rule.scope}:${rule.value}`;
    let data: unknown = null;
    let error: { message?: string } | null = null;
    try {
      ({ data, error } = await supabase.rpc("bump_rate_limit", {
        p_key: key,
        p_window_seconds: rule.windowSeconds,
        p_limit: rule.limit,
      }));
    } catch (thrown) {
      error = { message: thrown instanceof Error ? thrown.message : String(thrown) };
    }
    // Never block a real applicant because the limiter itself is unavailable.
    if (error) {
      console.error("[QuickHire] rate limit check failed:", error.message || error);
      continue;
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (row && row.allowed === false) {
      const retryAfter = Math.max(1, Number(row.retry_after) || 60);
      if (!blocked || retryAfter > blocked.retryAfter) blocked = { retryAfter };
    }
  }

  if (!blocked) return { ok: true };
  return {
    ok: false,
    retryAfter: blocked.retryAfter,
    message: messageTemplate.replace("{minutes}", describe(blocked.retryAfter)),
  };
}

function sendRateLimited(res: any, decision: { retryAfter: number; message: string }) {
  res.setHeader("Retry-After", String(decision.retryAfter));
  return res.status(429).json({
    error: decision.message,
    retry_after_seconds: decision.retryAfter,
  });
}

// The rules the public endpoints use. Per-IP numbers are deliberately loose:
// a family on one connection or an office behind one NAT shares an address, and
// locking them out of a job application is worse than one slow script.
const APPLY_RULES = (ip: string, phone: string): LimitRule[] => [
  { scope: "apply-ip-hour", value: ip, limit: 20, windowSeconds: 3600 },
  { scope: "apply-ip-day", value: ip, limit: 60, windowSeconds: 86400 },
  { scope: "apply-phone-hour", value: phone, limit: 4, windowSeconds: 3600 },
  { scope: "apply-phone-day", value: phone, limit: 10, windowSeconds: 86400 },
];

const UPLOAD_RULES = (ip: string): LimitRule[] => [
  { scope: "upload-ip-hour", value: ip, limit: 80, windowSeconds: 3600 },
  { scope: "upload-ip-day", value: ip, limit: 300, windowSeconds: 86400 },
];

const UPLOAD_MESSAGE = TOO_MANY_UPLOADS;

const TOO_MANY_LOOKUPS =
  "Too many lookups have come from this connection in a short time. Please wait about {minutes} and try again.";

// Tracking is a read, so the budget is looser than applying, but a phone number
// is still one person: nobody needs to look up their own status fifty times an hour.
const TRACK_RULES = (ip: string, phone: string): LimitRule[] => [
  { scope: "track-ip-hour", value: ip, limit: 60, windowSeconds: 3600 },
  { scope: "track-ip-day", value: ip, limit: 300, windowSeconds: 86400 },
  { scope: "track-phone-hour", value: phone, limit: 30, windowSeconds: 3600 },
  { scope: "track-phone-day", value: phone, limit: 80, windowSeconds: 86400 },
];

const TRACK_MESSAGE = TOO_MANY_LOOKUPS;
// ─── end rate limiting ───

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

// Inlined for standalone Vercel runtime.
export function transcriptionApiKey(): string {
  return (process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || "").trim();
}

// The recorder produces webm/opus in Chrome and m4a in Safari, and an upload can be
// mp3, wav or ogg. The provider wants the format named separately from the bytes.
export function audioFormatFor(path: string, contentType?: string | null): string {
  const extension = (path.split("?")[0].split(".").pop() || "").toLowerCase();
  const byExtension: Record<string, string> = {
    m4a: "m4a",
    mp4: "m4a",
    mp3: "mp3",
    mpeg: "mp3",
    wav: "wav",
    ogg: "ogg",
    oga: "ogg",
    opus: "ogg",
    webm: "webm",
    flac: "flac",
    aac: "aac",
  };
  if (byExtension[extension]) return byExtension[extension];

  const type = (contentType || "").toLowerCase();
  if (type.includes("mp4") || type.includes("m4a")) return "m4a";
  if (type.includes("mpeg") || type.includes("mp3")) return "mp3";
  if (type.includes("wav")) return "wav";
  if (type.includes("ogg") || type.includes("opus")) return "ogg";
  if (type.includes("flac")) return "flac";
  if (type.includes("aac")) return "aac";
  return "webm";
}


// Zero-cost voice screening on OpenRouter's free multimodal models.
//
// One request does the whole job: the model hears the recording, writes down what
// it heard, names the language it heard it in, and scores the answer against the
// role. It costs nothing, so it is the default when VOICE_AUDIO_MODEL is set.
// Free models are capped per account (20 requests a minute, 50 a day until about
// 10 dollars of credit has ever been purchased), so that cap is the ceiling on
// how many candidates can be scored in a day.

// OpenRouter serves multimodal audio input through the Responses API, which takes
// only wav or mp3. The recorder converts to wav before upload, so this file always
// sends wav.
const RESPONSES_ENDPOINT = "https://openrouter.ai/api/v1/responses";
const free_REQUEST_TIMEOUT_MS = 120_000;

const free_LANGUAGE_CODES: Record<string, string> = {
  english: "en", german: "de", deutsch: "de", spanish: "es", espanol: "es", "español": "es",
  french: "fr", francais: "fr", "français": "fr", italian: "it", italiano: "it",
  dutch: "nl", nederlands: "nl", portuguese: "pt", portugues: "pt", "português": "pt",
  arabic: "ar", turkish: "tr", russian: "ru", polish: "pl", romanian: "ro", greek: "el",
};

export function freeAudioModel(): string {
  const model = (process.env.VOICE_AUDIO_MODEL || "").trim();
  return model === "meta/muse-ember-1.1:free" ? model : "";
}

export function normalizeLanguage(value: unknown): string {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!raw) return "";
  if (/^[a-z]{2}$/.test(raw)) return raw;
  const byName = free_LANGUAGE_CODES[raw];
  if (byName) return byName;
  const firstWord = raw.split(/[\s(,]/)[0];
  return free_LANGUAGE_CODES[firstWord] || "";
}

export type FreeAudioScore = {
  language: number;
  comm: number;
  exp: number;
  total: number;
  evidence: string[];
  reason: string;
  promptAdherence: string;
};

export type FreeAudioEvaluation =
  | {
      ok: true;
      transcript: string;
      heardLanguage: string;
      languageMatch: boolean | null;
      score: FreeAudioScore | null;
      model: string;
    }
  | { ok: false; error: string; retryable: boolean };

const SYSTEM_PROMPT = `You are given one recorded answer from a candidate applying to a QuickHire Egypt role, and the role itself. You hear the audio.

Return JSON only, no markdown fences, with exactly these fields:
{
  "transcript": "the words you heard, verbatim, in the language spoken",
  "heard_language": "ISO 639-1 code of the language you heard, or an empty string when there was no speech",
  "language_match": true or false,
  "language_score": 0 to 10,
  "comm_score": 0 to 10,
  "exp_score": 0 to 10,
  "prompt_adherence": "on_topic" or "partly" or "off_topic",
  "evidence": ["two or three short verbatim quotes from the transcript"],
  "ai_reason": "one sentence, at most 22 words, saying why a recruiter should interview or pass"
}

Rules:
- If you hear no speech, only noise, or nothing intelligible, set transcript to "", heard_language to "", and every score to null. Never invent words that were not spoken.
- language_score grades command of the role's required language, which is not English by default.
- If the candidate did not speak the role's required language, set language_match to false and language_score to at most 2.
- comm_score grades structure, clarity, confidence and customer-facing tone.
- exp_score grades relevant experience actually evidenced in the answer.
- Judge only what you hear. A declared level is not evidence.
- transcript must be what you actually heard, not a cleaned-up or translated version.`;

function free_clamp10(value: unknown): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(10, Math.max(0, n)) * 10) / 10;
}

// The Responses API returns an output array of items whose content holds text
// parts. Some providers also expose a flat output_text, so both are checked.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractOutputText(json: any): string {
  if (typeof json?.output_text === "string" && json.output_text.trim()) return json.output_text;
  const parts: string[] = [];
  if (Array.isArray(json?.output)) {
    for (const item of json.output) {
      if (Array.isArray(item?.content)) {
        for (const part of item.content) {
          if (typeof part?.text === "string" && part.text.trim()) parts.push(part.text);
        }
      }
    }
  }
  if (parts.length > 0) return parts.join("\n");
  const choice = json?.choices?.[0]?.message?.content;
  return typeof choice === "string" ? choice : "";
}

export async function evaluateWithAudioModel(args: {
  apiKey: string;
  model: string;
  bytes: Uint8Array;
  format: string;
  roleText: string;
  question: string;
  requiredLanguage: string;
}): Promise<FreeAudioEvaluation> {
  const userText = `${args.roleText}

QUESTION THE CANDIDATE WAS ASKED
${args.question || "Introduce yourself and describe your relevant experience."}

REQUIRED LANGUAGE FOR THIS ROLE
${args.requiredLanguage}

Listen to the attached recording and answer with the JSON object described in your instructions.`;

  if (args.model !== freeAudioModel() || !args.model) return { ok: false, error: "Free audio model is not configured.", retryable: false };

  const acceptedFormats = ["wav", "mp3"];
  if (!acceptedFormats.includes(args.format)) {
    return {
      ok: false,
      error: `The recording is ${args.format}, which the model cannot take; it needs wav or mp3.`,
      retryable: false,
    };
  }

  const audioPart = {
    type: "input_audio" as const,
    input_audio: {
      data: Buffer.from(args.bytes).toString("base64"),
      format: args.format,
    },
  };

  const send = async (withAudio: boolean) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), withAudio ? free_REQUEST_TIMEOUT_MS : 5_000);
    try {
      const res = await fetch(RESPONSES_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${args.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://quickhire-egypt.vercel.app",
          "X-Title": "QuickHire voice screening",
        },
        body: JSON.stringify({
          model: args.model,
          stream: false,
          ...(withAudio ? { instructions: SYSTEM_PROMPT, max_output_tokens: 1200 } : {}),
          input: [
            {
              role: "user",
              content: withAudio
                ? [
                    { type: "input_text", text: userText },
                    audioPart,
                  ]
                : [{ type: "input_text", text: "Reply with the single word ready." }],
            },
          ],
        }),
        signal: controller.signal,
      });
      return { res, timer };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  };

  let mainTimer: ReturnType<typeof setTimeout> | undefined;
  try {
    const first = await send(true);
    mainTimer = first.timer;
    const res = first.res;

    let probeStatus: number | null = null;
    if (res.status === 404) {
      const probe = await send(false).catch(() => null);
      if (probe) {
        probeStatus = probe.res.status;
        clearTimeout(probe.timer);
        void probe.res.body?.cancel().catch(() => {});
      }
    }

    if (!res.ok) {
      // Do not log the provider message or metadata. Either can echo candidate data.
      const errorBody: unknown = await res.json().catch(() => null);
      const candidateCode = (errorBody as { error?: { code?: unknown } } | null)?.error?.code;
      const providerCode = typeof candidateCode === "number" && Number.isInteger(candidateCode)
        && candidateCode >= 100 && candidateCode <= 599 ? candidateCode : null;
      console.error("[QuickHire free audio] provider error", {
        status: res.status,
        providerCode,
        probeStatus,
        failure: res.status === 404 ? "no_matching_endpoint" : res.status === 429 ? "rate_limited" : "request_rejected",
      });
      const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
      const detail = probeStatus === null ? "" : `, text-only probe HTTP ${probeStatus}`;
      return { ok: false, error: `Listening failed (HTTP ${res.status}${detail}).`, retryable };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json();
    const raw = String(extractOutputText(json) || "")
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let parsed: any = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          parsed = null;
        }
      }
    }

    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "The listening model returned an unusable answer.", retryable: true };
    }

    const transcript = typeof parsed.transcript === "string" ? parsed.transcript.trim() : "";
    const heardLanguage = normalizeLanguage(parsed.heard_language);
    const language = free_clamp10(parsed.language_score);
    const comm = free_clamp10(parsed.comm_score);
    const exp = free_clamp10(parsed.exp_score);

    // No transcript or no numbers means the model heard nothing usable, whatever
    // it put in the other fields. The caller decides what to save.
    if (!transcript || language === null || comm === null || exp === null) {
      return {
        ok: true,
        transcript,
        heardLanguage,
        languageMatch: null,
        score: null,
        model: args.model,
      };
    }

    const evidence = Array.isArray(parsed.evidence)
      ? parsed.evidence.filter((e: unknown) => typeof e === "string" && e.trim()).slice(0, 3)
      : [];

    return {
      ok: true,
      transcript,
      heardLanguage,
      languageMatch: typeof parsed.language_match === "boolean" ? parsed.language_match : null,
      score: {
        language,
        comm,
        exp,
        total: Math.round((language + comm + exp) * 10) / 10,
        evidence,
        reason:
          typeof parsed.ai_reason === "string" && parsed.ai_reason.trim()
            ? parsed.ai_reason.trim()
            : "Evaluated against the role by QuickHire.",
        promptAdherence:
          typeof parsed.prompt_adherence === "string" ? parsed.prompt_adherence : "on_topic",
      },
      model: args.model,
    };
  } catch (err: unknown) {
    const aborted = err instanceof Error && err.name === "AbortError";
    console.error("[QuickHire free audio] request failed", aborted ? "timeout" : "request_or_response_error");
    return {
      ok: false,
      error: aborted ? "Listening timed out." : "The listening model could not be reached.",
      retryable: true,
    };
  } finally {
    clearTimeout(mainTimer);
  }
}

// Voice-note screening for QuickHire.
//
// One pass per application: sign the private recording, transcribe it with a model
// that actually listens, decide whether there is usable speech and whether it was
// in the role's language, then score it against that role. Every step can end in a
// recorded reason instead of a score, and no score is invented when nothing was heard.


const SIGNED_URL_SECONDS = 120;
const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;

const LANGUAGE_CODES: Record<string, string> = {
  english: "en",
  german: "de",
  spanish: "es",
  french: "fr",
  italian: "it",
  dutch: "nl",
  portuguese: "pt",
  arabic: "ar",
  turkish: "tr",
  russian: "ru",
  polish: "pl",
  romanian: "ro",
  greek: "el",
  hindi: "hi",
  urdu: "ur",
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  nl: "Dutch",
  pt: "Portuguese",
  ar: "Arabic",
  tr: "Turkish",
  ru: "Russian",
  pl: "Polish",
  ro: "Romanian",
  el: "Greek",
  hi: "Hindi",
  ur: "Urdu",
};

// Whisper invents captions when it hears silence or noise. These are the phrases it
// reaches for most often, so a transcript made only of them is treated as no speech.
const HALLUCINATION_PHRASES = [
  "thank you for watching",
  "thanks for watching",
  "subtitles by",
  "amara org",
  "subscribe to my channel",
  "subscribe to the channel",
  "شكرا للمشاهدة",
  "اشترك في القناة",
  "ترجمة نانسي قنقر",
];

export function requiredLanguageCode(roleLanguage?: string | null): string {
  const key = (roleLanguage || "").trim().toLowerCase();
  return LANGUAGE_CODES[key] || "en";
}

export function languageName(code?: string | null): string {
  const key = (code || "").trim().toLowerCase();
  return LANGUAGE_NAMES[key] || (key ? key.toUpperCase() : "the required language");
}

export type VoiceNoteRecord = {
  lang?: string;
  path?: string;
  storageProof?: string;
  emberAudioConsentProof?: string;
  duration_seconds?: number;
  detected_language?: string;
  transcript?: string;
  transcription_model?: string;
  transcription_cost_usd?: number;
};

export type ScoringStatus = "done" | "language_mismatch" | "no_speech" | "error";

export type VoiceScoringOutcome = {
  status: ScoringStatus;
  // The column is still called english_score; it now holds command of the role's language.
  english_score: number | null;
  comm_score: number | null;
  exp_score: number | null;
  total_score: number | null;
  ai_notes: string;
  ai_reason: string;
  transcripts: Record<string, string>;
  voice_notes: VoiceNoteRecord[];
  scored_language: string | null;
  language_match: boolean | null;
  transcription_model: string | null;
  transcription_cost_usd: number | null;
  scoring_model: string | null;
  evidence: string[];
  retryable: boolean;
};

export type SpeechAssessment = { usable: boolean; reason: string };

export function assessSpeech(args: {
  text: string;
  durationSeconds: number;
}): SpeechAssessment {
  const text = (args.text || "").trim();
  if (!text) return { usable: false, reason: "no speech was detected in the recording" };

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 4) {
    return { usable: false, reason: `only ${words.length} word(s) of speech were heard` };
  }

  const lowered = text.toLowerCase();
  const captionOnly = HALLUCINATION_PHRASES.some((phrase) => lowered.includes(phrase));
  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))).size;
  if (captionOnly && uniqueWords < 12) {
    return { usable: false, reason: "the recording contained no speech, only background noise" };
  }
  if (uniqueWords < 4) {
    return { usable: false, reason: "the recording repeated a single phrase" };
  }

  // A real answer to a 30 to 120 second prompt runs well above this. Below it the
  // recording is mostly silence with a word or two in it.
  if (args.durationSeconds >= 10) {
    const wordsPerSecond = words.length / args.durationSeconds;
    if (wordsPerSecond < 0.35) {
      return { usable: false, reason: "there was too little speech in the recording to judge" };
    }
  }

  return { usable: true, reason: "" };
}

function emptyOutcome(args: {
  status: ScoringStatus;
  notes: VoiceNoteRecord[];
  message: string;
  scoredLanguage: string | null;
  transcriptionModel?: string | null;
  transcriptionCost?: number | null;
  retryable?: boolean;
  transcripts?: Record<string, string>;
  languageMatch?: boolean | null;
}): VoiceScoringOutcome {
  return {
    status: args.status,
    english_score: null,
    comm_score: null,
    exp_score: null,
    total_score: null,
    ai_notes: args.message,
    ai_reason: args.message,
    transcripts: args.transcripts || {},
    voice_notes: args.notes,
    scored_language: args.scoredLanguage,
    language_match: args.languageMatch ?? null,
    transcription_model: args.transcriptionModel || null,
    transcription_cost_usd: args.transcriptionCost ?? null,
    scoring_model: null,
    evidence: [],
    retryable: args.retryable ?? false,
  };
}

function objectKeyFromStoredPath(storedPath: string): string {
  const prefix = "voice-notes:";
  if (!storedPath.startsWith(prefix)) return "";
  const key = storedPath.slice(prefix.length);
  if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) return "";
  return key;
}

function proofMatches(serviceKey: string, applicationId: string, objectKey: string, proof?: string): boolean {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  const expected = createHmac("sha256", serviceKey)
    .update(JSON.stringify(["quickhire:stored-voice:v1", applicationId, objectKey]))
    .digest("hex");
  return timingSafeEqual(Buffer.from(expected), Buffer.from(proof));
}

// A server-issued receipt binds this disclosure version to this application and recording.
export function emberAudioConsentProof(serviceKey: string, applicationId: string, objectKey: string): string {
  return createHmac("sha256", serviceKey)
    .update(JSON.stringify(["quickhire:ember-vertex-audio-consent:v1", applicationId, objectKey]))
    .digest("hex");
}

function hasEmberAudioConsent(serviceKey: string, applicationId: string, objectKey: string, proof?: string): boolean {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  return timingSafeEqual(Buffer.from(emberAudioConsentProof(serviceKey, applicationId, objectKey)), Buffer.from(proof));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function questionForNote(offer: any, noteLanguage: string): string {
  const notes = offer?.form_schema?.voice_notes;
  if (!Array.isArray(notes)) return "";
  const match = notes.find(
    (n: { lang?: string; prompt?: string }) => (n.lang || "").toLowerCase() === noteLanguage.toLowerCase()
  );
  return (match?.prompt || notes[0]?.prompt || "") as string;
}

// ─── Zero-cost path: one free multimodal model hears and scores ────────────────

function roleTextForModel(offer: {
  title?: string;
  company?: string;
  category?: string;
  language?: string | null;
  salary_text?: string;
  location?: string;
  requirements?: string[];
} | null): string {
  const role = offer || {};
  const requirements = Array.isArray(role.requirements) && role.requirements.length > 0
    ? role.requirements.map((r) => `- ${r}`).join("\n")
    : "- No requirements were listed for this role.";
  return `ROLE
Title: ${role.title || "Unnamed role"}
Company: ${role.company || "QuickHire client"}
Category: ${role.category || "Customer support"}
Required language: ${role.language || "English"}
Salary band: ${role.salary_text || "Not stated"}
Location: ${role.location || "Cairo, Egypt"}
Requirements:
${requirements}`;
}

async function runFreeAudioScoring(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any;
  serviceKey: string;
  applicationId: string;
  model: string;
}): Promise<VoiceScoringOutcome | null> {
  const { supabase, serviceKey, applicationId, model } = args;

  const { data: row, error } = await supabase
    .from("applications")
    .select(
      `id, voice_notes, transcripts,
       offer:offers(title, company, category, language, salary_text, location, requirements, form_schema)`
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (error) {
    console.error("[QuickHire free audio] could not load application", error.message);
    return null;
  }
  if (!row) return null;

  const notes: VoiceNoteRecord[] = Array.isArray(row.voice_notes) ? row.voice_notes : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const offer: any = row.offer || null;
  const roleLanguage: string = (offer?.language || notes[0]?.lang || "English") as string;
  const requiredCode = requiredLanguageCode(roleLanguage);
  const requiredName = languageName(requiredCode);

  const persist = async (outcome: VoiceScoringOutcome) => {
    const { error: updateError } = await supabase
      .from("applications")
      .update({
        english_score: outcome.english_score,
        comm_score: outcome.comm_score,
        exp_score: outcome.exp_score,
        total_score: outcome.total_score,
        ai_notes: outcome.ai_notes,
        ai_reason: outcome.ai_reason,
        transcripts: outcome.transcripts,
        voice_notes: outcome.voice_notes,
        scoring_status: outcome.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);
    if (updateError) throw new Error("Could not save the scoring result.");
    return outcome;
  };

  const apiKey = transcriptionApiKey();
  if (!apiKey) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: scoring is not configured on the server.",
      scoredLanguage: requiredCode,
    }));
  }

  if (notes.length === 0) {
    return persist(emptyOutcome({
      status: "no_speech",
      notes,
      message: "No score: no voice note was uploaded with this application.",
      scoredLanguage: requiredCode,
    }));
  }

  const note = notes[0];
  const storedPath = typeof note.path === "string" ? note.path : "";
  const objectKey = objectKeyFromStoredPath(storedPath);

  if (!objectKey || !proofMatches(serviceKey, applicationId, objectKey, note.storageProof)) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: the recording could not be verified against this application.",
      scoredLanguage: requiredCode,
    }));
  }

  if (!hasEmberAudioConsent(serviceKey, applicationId, objectKey, note.emberAudioConsentProof)) {
    return emptyOutcome({
      status: "error", notes, message: "Not scored: consent for third-party AI voice scoring is not on file.",
      scoredLanguage: requiredCode, transcripts: row.transcripts || {}, retryable: false,
    });
  }

  const { data: signed } = await supabase.storage
    .from("voice-notes")
    .createSignedUrl(objectKey, SIGNED_URL_SECONDS);

  if (!signed?.signedUrl) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: the recording could not be opened for scoring.",
      scoredLanguage: requiredCode,
      retryable: true,
    }));
  }

  let bytes: Uint8Array;
  try {
    const audioRes = await fetch(signed.signedUrl);
    if (!audioRes.ok) throw new Error(`HTTP ${audioRes.status}`);
    const buffer = await audioRes.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_DOWNLOAD_BYTES) {
      throw new Error("unexpected recording size");
    }
    bytes = new Uint8Array(buffer);
  } catch (err) {
    console.error("[QuickHire free audio] could not download recording", err);
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: the recording could not be downloaded for scoring.",
      scoredLanguage: requiredCode,
      retryable: true,
    }));
  }

  const evaluation = await evaluateWithAudioModel({
    apiKey,
    model,
    bytes,
    format: audioFormatFor(objectKey),
    roleText: roleTextForModel(offer),
    question: questionForNote(offer, note.lang || requiredName),
    requiredLanguage: requiredName,
  });

  if (!evaluation.ok) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: `Not scored: ${evaluation.error}`,
      scoredLanguage: requiredCode,
      transcriptionModel: model,
      transcriptionCost: 0,
      retryable: evaluation.retryable,
    }));
  }

  const assessed = assessSpeech({
    text: evaluation.transcript,
    durationSeconds: Number(note.duration_seconds) || 0,
  });

  const transcriptMap: Record<string, string> = { ...(row.transcripts || {}) };
  if (evaluation.transcript) transcriptMap[note.lang || requiredName] = evaluation.transcript;

  const heardNotes: VoiceNoteRecord[] = [{
    ...note,
    detected_language: evaluation.heardLanguage || note.detected_language,
    transcript: evaluation.transcript || note.transcript,
    transcription_model: model,
    transcription_cost_usd: 0,
  }];

  if (!assessed.usable || !evaluation.score || !evaluation.heardLanguage) {
    const reason = assessed.usable
      ? "the model could not verify the spoken language or score it"
      : assessed.reason;
    return persist(emptyOutcome({
      status: "no_speech",
      notes: heardNotes,
      message: `No score: ${reason}. The candidate needs to record again.`,
      scoredLanguage: requiredCode,
      transcriptionModel: model,
      transcriptionCost: 0,
      transcripts: transcriptMap,
    }));
  }

  const heardCode = evaluation.heardLanguage;
  const languageMatch = heardCode ? heardCode === requiredCode : null;
  const languageScore = languageMatch === false
    ? Math.min(evaluation.score.language, 2)
    : evaluation.score.language;
  const total = Math.round((languageScore + evaluation.score.comm + evaluation.score.exp) * 10) / 10;
  const mismatchNote = languageMatch === false
    ? ` Spoke ${languageName(heardCode)}; the role requires ${requiredName}.`
    : languageMatch === null
      ? " The spoken language could not be confirmed from the recording."
      : "";

  return persist({
    status: languageMatch === false ? "language_mismatch" : "done",
    english_score: languageScore,
    comm_score: evaluation.score.comm,
    exp_score: evaluation.score.exp,
    total_score: total,
    ai_notes: `${evaluation.score.reason}${mismatchNote}`.trim(),
    ai_reason: `${evaluation.score.reason}${mismatchNote}`.trim(),
    transcripts: transcriptMap,
    voice_notes: heardNotes,
    scored_language: requiredCode,
    language_match: languageMatch,
    transcription_model: model,
    transcription_cost_usd: 0,
    scoring_model: model,
    evidence: evaluation.score.evidence,
    retryable: false,
  });
}

/**
 * Score one application's voice note. Uses the free multimodal model when
 * VOICE_AUDIO_MODEL is set; otherwise stop without making a provider call.
 */
export async function runApplicationScoring(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any;
  serviceKey: string;
  applicationId: string;
}): Promise<VoiceScoringOutcome | null> {
  const model = freeAudioModel();
  if (model) {
    return runFreeAudioScoring({ ...args, model });
  }
  throw new Error("Free audio model is not configured. No provider call was made.");
}

const autoScoreEnabled = process.env.QUICKHIRE_AUTO_SCORE === "true" && Boolean(freeAudioModel());
const pendingScoring = (autoScore: boolean) => ({
  english_score: null,
  comm_score: null,
  exp_score: null,
  total_score: null,
  ai_reason: autoScore ? "Scoring in progress" : "Not scored yet",
  ai_notes: autoScore ? "Scoring in progress" : "Not scored yet",
  transcripts: {} as Record<string, string>,
  scoring_status: autoScore ? "pending" : "failed",
});

export const config = {
  runtime: "nodejs",
};

// One switch for AI voice screening; default off. Set AI_SCREENING_ENABLED=true to turn it back on.
const AI_SCREENING_ENABLED = String(process.env.AI_SCREENING_ENABLED ?? "false").toLowerCase() === "true";


const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

// Server-issued proof of a fresh upload. Do not store it alongside the recording.
const voiceReceipt = (path: string) => createHmac("sha256", SUPABASE_SERVICE_ROLE_KEY)
  .update(`quickhire:voice-upload:v1:${path}`).digest("hex");

// This file is bundled on its own by the platform, so it cannot import from
// src/. The number rule is copied verbatim from src/lib/phone.ts and checked
// against it by scripts/check-phone-parity.mjs. Edit the canonical file first,
// then copy the functions here unchanged.
type EgyptMobile =
  | { ok: true; e164: string; national: string; local: string }
  | { ok: false; reason: string };

function toLatinDigits(value: string): string {
  // Egyptian keyboards type ٠١٢٣٤٥٦٧٨٩ as often as 0123456789. A number is a
  // number, so the two are folded together before anything is parsed.
  return (value || "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function normalizeEgyptMobile(raw: string | null | undefined): EgyptMobile {
  const trimmed = toLatinDigits(raw ?? "").trim();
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

function egyptMobileLookupForms(raw: string | null | undefined): string[] {
  const parsed = normalizeEgyptMobile(raw);
  if (!parsed.ok) return [];
  return [parsed.e164, parsed.local, parsed.national, `0020${parsed.national}`, `20${parsed.national}`];
}


function normalizePhone(raw: string): string {
  const parsed = normalizeEgyptMobile(raw);
  return parsed.ok ? parsed.e164 : "";
}

function extractCleanFirstName(fullName: string): string {
  const trimmed = (fullName || "").trim();
  const firstWord = trimmed.split(/\s+/)[0] || "";
  return firstWord.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8) || "APPLICANT";
}

function generateCandidateReferralCode(name: string, phone: string, existingCodes: string[]): string {
  const handle = extractCleanFirstName(name);
  const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
  const tail = cleanPhone.length >= 4 ? cleanPhone.slice(-4) : Math.floor(1000 + Math.random() * 9000).toString();
  const baseCode = `REF-${handle}-${tail}`;
  if (!existingCodes.includes(baseCode)) return baseCode;
  let counter = 2;
  while (existingCodes.includes(`${baseCode}-${counter}`)) {
    counter++;
  }
  return `${baseCode}-${counter}`;
}

function generateGatePassCode(): string {
  return `QH-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    console.error("[QuickHire Apply] SUPABASE_SERVICE_ROLE_KEY is not set on the server.");
    return res.status(500).json({ error: "Applications are temporarily unavailable. Please try again shortly." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { data } = body || {};

    if (!data || !data.offer_id || !data.full_name || !data.email || !data.phone) {
      return res.status(400).json({ error: "Missing required application fields." });
    }

    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(data.phone);
    if (!cleanPhone) {
      const parsed = normalizeEgyptMobile(data.phone);
      return res.status(400).json({
        error: parsed.ok ? "Enter a valid Egyptian mobile number." : parsed.reason,
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // 0. Flood guard, before any work is done or any row is written. Counted per
    // connection and per phone number: one connection is a family or an office,
    // one phone number is one person.
    const callerIp = clientIp(req);
    const limit = await enforceRateLimits(supabase, APPLY_RULES(callerIp, cleanPhone));
    if (!limit.ok) {
      console.warn("[QuickHire Apply] rate limited", { ip: callerIp, retryAfter: limit.retryAfter });
      return sendRateLimited(res, limit);
    }

    // 1. Duplicate Application Check on specific offer
    const { data: existingApps, error: checkError } = await supabase
      .from("applications")
      .select("id, email, phone")
      .eq("offer_id", data.offer_id);

    if (!checkError && existingApps && existingApps.length > 0) {
      const isDuplicate = existingApps.some((row: { email?: string | null; phone?: string | null }) => {
        const rowEmail = (row.email || "").trim().toLowerCase();
        const rowPhone = normalizePhone(row.phone || "");
        return (cleanEmail && rowEmail === cleanEmail) || (cleanPhone && rowPhone === cleanPhone);
      });

      if (isDuplicate) {
        return res.status(409).json({
          error:
            "You have already applied for this specific position. You can apply for other available offers, but only one application is permitted per offer.",
          duplicate: true,
        });
      }
    }

    // 2. Fetch Offer details
    const { data: offerRow } = await supabase
      .from("offers")
      .select("*")
      .eq("id", data.offer_id)
      .maybeSingle();
    if (!offerRow || offerRow.status !== "active") {
      return res.status(410).json({ error: "This role is no longer accepting applications." });
    }

    // 5. Existing Referral Codes Check
    const { data: codeRows } = await supabase
      .from("applications")
      .select("referral_code")
      .not("referral_code", "is", null);

    const existingCodes = (codeRows ?? [])
      .map((r: { referral_code: string | null }) => r.referral_code)
      .filter(Boolean) as string[];

    const refCode = generateCandidateReferralCode(data.full_name, data.phone, existingCodes);
    const newId = crypto.randomUUID();
    const gatePassCode = generateGatePassCode();
    const now = new Date().toISOString();

    const consentedToEmberAudio = data.voice_ai_consent === "ember-vertex-audio-v1";
    const autoScore = AI_SCREENING_ENABLED && autoScoreEnabled && consentedToEmberAudio;
    const initialScoring = pendingScoring(autoScore);
    const storedVoiceNotes = [];
    const incomingNotes = Array.isArray(data.voice_notes) ? data.voice_notes : [];
    // The voice note is the application: an application without one is not the
    // thing an employer is being asked to judge.
    if (!incomingNotes.length) {
      return res.status(400).json({ error: "A voice note is required with every application." });
    }
    for (const note of incomingNotes) {
      const path = note?.path;
      const receipt = note?.uploadReceipt;
      if (typeof path !== "string" || path.length > 512 || typeof receipt !== "string" ||
          !/^[a-f0-9]{64}$/.test(receipt) ||
          !timingSafeEqual(Buffer.from(receipt), Buffer.from(voiceReceipt(path)))) {
        return res.status(400).json({ error: "Voice note upload could not be verified. Please upload it again." });
      }
      const seconds = Number(note.duration_seconds);
      if (!Number.isFinite(seconds) || seconds < 30 || seconds > 120) {
        return res.status(400).json({ error: "The voice note has to run between 30 seconds and two minutes." });
      }
      const storageProof = createHmac("sha256", SUPABASE_SERVICE_ROLE_KEY)
        .update(JSON.stringify(["quickhire:stored-voice:v1", newId, path])).digest("hex");
      storedVoiceNotes.push({
        lang: note.lang, path: `voice-notes:${path}`, storageProof, duration_seconds: note.duration_seconds,
        ...(consentedToEmberAudio ? { emberAudioConsentProof: emberAudioConsentProof(SUPABASE_SERVICE_ROLE_KEY, newId, path) } : {}),
      });
    }

    // 6. Secure Insert via Service Role
    const { error: insertError } = await supabase.from("applications").insert({
      id: newId,
      offer_id: data.offer_id,
      full_name: data.full_name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      age: data.age ?? null,
      location: data.location ?? null,
      grad_status: data.grad_status ?? null,
      english_level: data.english_level ?? null,
      experience_years: data.experience_years ?? null,
      salary_expectation: data.salary_expectation ?? null,
      answers: data.answers ?? {},
      cv_path: data.cv_path ?? null,
      cv_data: data.cv_data ?? null,
      voice_notes: storedVoiceNotes,
      transcripts: initialScoring.transcripts,
      english_score: initialScoring.english_score,
      comm_score: initialScoring.comm_score,
      exp_score: initialScoring.exp_score,
      total_score: initialScoring.total_score,
      ai_notes: initialScoring.ai_notes,
      ai_reason: initialScoring.ai_reason,
      status: "new",
      admin_notes: null,
      cv_review_notes: null,
      cv_review_status: null,
      scoring_status: initialScoring.scoring_status,
      referred_by: data.referred_by?.trim() ? data.referred_by.trim() : null,
      referral_code: refCode,
      gate_pass_code: gatePassCode,
      created_at: now,
      updated_at: now,
    });

    if (insertError) {
      console.error("[QuickHire Apply API Error]:", insertError);
      return res.status(500).json({ error: `Failed to record application: ${insertError.message}` });
    }

    // Listen to the recording and score it against this role. If anything fails,
    // the application is already saved and the row keeps the reason instead of a score.
    let scored = {
      english_score: null as number | null,
      comm_score: null as number | null,
      exp_score: null as number | null,
      total_score: null as number | null,
      ai_reason: autoScore ? "Scoring in progress" : "Not scored yet",
      scoring_status: autoScore ? "pending" : "failed",
    };
    // Returned to the candidate so they can see what was heard, and so the same
    // answer proves on the spot whether the deployed model actually listened.
    let heard = {
      detected_language: null as string | null,
      required_language: null as string | null,
      transcript: "",
    };
    // The mail goes out before the response is sent. Once res.json() has been
    // called this function can be frozen, and mail that runs after it never
    // leaves: that is exactly why the confirmation was never arriving.
    // Tell the candidate we have it, and tell the employer someone applied. Both
    // are best-effort: a mail failure must never turn a saved application into an
    // error for the person who just filled the form.
    try {
      // A pending row and its short token, so the invitation in this email has a
      // working /n/<token> link. This step is allowed to fail on its own: the
      // confirmation below is the email that matters and must never be lost
      // because the letter's table had a bad day.
      let newsletterConfirmUrl: string | undefined;
      try {
        const pending = await newsletterEnsurePending(supabase, cleanEmail, "application-confirmation");
        if (pending.ok && pending.token) newsletterConfirmUrl = `${emailConfig().origin}/n/${pending.token}`;
      } catch (newsletterErr) {
        console.error("[QuickHire Apply] newsletter token failed:", newsletterErr);
      }
      const confirmation = candidateConfirmationEmail({
        fullName: data.full_name.trim(),
        roleTitle: offerRow.title,
        company: offerRow.company,
        applicationId: newId,
        reference: refCode,
        newsletterConfirmUrl,
      });
      await sendEmail({ to: cleanEmail, ...confirmation });

      if (offerRow.employer_id) {
        const { data: employerRow } = await supabase
          .from("employers")
          .select("company_name, contact_email")
          .eq("id", offerRow.employer_id)
          .maybeSingle();
        const to = employerRow?.contact_email;
        if (to) {
          const alert = employerNewApplicationEmail({
            company: employerRow?.company_name || offerRow.company,
            candidateName: data.full_name.trim(),
            roleTitle: offerRow.title,
            count: 1,
          });
          await sendEmail({ to, ...alert });
        }
      }
    } catch (mailErr) {
      console.error("[QuickHire Apply] confirmation mail failed:", mailErr);
    }

    // Answer the candidate first. Scoring is a model call that can take a minute,
    // and the submit screen must not sit on "Uploading 100%" while it runs. The
    // row already carries scoring_status "pending", so the score lands on its own.
    res.status(200).json({
      ok: true,
      id: newId,
      referral_code: refCode,
      gate_pass_code: gatePassCode,
      scores: {
        english_score: scored.english_score,
        comm_score: scored.comm_score,
        exp_score: scored.exp_score,
        total_score: scored.total_score,
        ai_reason: scored.ai_reason,
        scoring_status: scored.scoring_status,
      },
      voice_check: {
        status: scored.scoring_status,
        detected_language: heard.detected_language,
        required_language: heard.required_language,
        transcript: heard.transcript,
      },
    });

    if (autoScore) try {
      const outcome = await runApplicationScoring({
        supabase,
        serviceKey: SUPABASE_SERVICE_ROLE_KEY,
        applicationId: newId,
      });
      if (!outcome) {
        console.warn("[QuickHire Apply] scoring returned no outcome for", newId);
      }
    } catch (err) {
      console.error("[QuickHire Apply] scoring failed:", err);
      // Leave the row honest rather than stuck on "pending" with no reason.
      await supabase
        .from("applications")
        .update({
          scoring_status: "error",
          ai_notes: "Not scored: scoring could not run.",
          ai_reason: "Not scored: scoring could not run.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", newId);
    }

    return;
  } catch (err: any) {
    console.error("[QuickHire Apply Exception]:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}

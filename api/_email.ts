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

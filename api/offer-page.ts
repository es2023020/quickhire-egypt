import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";


// ─── newsletter issues: generated from src/content/newsletter/issues.json, do not edit here ───
const NEWSLETTER_ISSUE_DATA: any[] = [
  {
    "number": 1,
    "slug": "issue-01",
    "publishedAt": "2026-12-13",
    "title": "The number on the listing is not the number in your bank",
    "dek": "Gross, net and \"up to\", explained in two minutes. Plus five roles paying what they say they pay.",
    "subject": "The number on the listing is not the number in your bank",
    "preheader": "Five roles this week, and two minutes on reading a salary properly.",
    "opening": [
      {
        "type": "p",
        "text": "This is the first issue, so here is what this is: every Sunday, one short letter with the roles worth your time this week and one thing about this market that nobody explains to you."
      },
      {
        "type": "p",
        "text": "Today's thing is money. Look at the pay line on any call centre listing in Egypt and you meet three different languages: \"up to 20,000\", \"12,000 plus commission\", \"18,000 gross\". They look like the same kind of number. They are not. One is a ceiling you may never reach, one is a base that grows with your sales, and one is a figure your deductions come out of."
      },
      {
        "type": "p",
        "text": "Compare them as written and you are picking the loudest number, not the best job. So: five roles below, with the pay copied exactly as the employer gave it. Then two minutes on how to read it."
      }
    ],
    "rolesIntro": "Open on the site this week. The pay line is the employer's own wording. Where they did not say net or gross, we did not guess.",
    "roles": [
      {
        "title": "Customer care representative, Dutch (bilingual)",
        "employer": "Top BPO Multinational",
        "location": "Cairo, Maadi",
        "pay": "EGP 63,394 per month, gross",
        "note": "The highest pay on the site right now. Dutch speakers are rare in Cairo, and the number says so.",
        "offerSlug": "customer-care-representative-dutch-bilingual"
      },
      {
        "title": "Customer care representative, German (bilingual)",
        "employer": "Top BPO Multinational",
        "location": "Cairo, Maadi",
        "pay": "EGP 48,500 per month, gross",
        "note": "German, same city, about 15,000 less than the Dutch role. Languages are priced by how many people have them.",
        "offerSlug": "customer-care-representative-german-bilingual"
      },
      {
        "title": "Customer care representative, English",
        "employer": "Global Outsourcing Leader",
        "location": "Cairo, Maadi",
        "pay": "EGP 16,000 per month, net",
        "note": "Net, not gross. Do not compare it with the two above until you have read the next section.",
        "offerSlug": "customer-care-representative-english-3"
      },
      {
        "title": "Back office representative, English (chat, email and outbound calls)",
        "employer": "Confidential Company",
        "location": "Cairo, Heliopolis",
        "pay": "EGP 15,200 per month, net",
        "note": "Mostly typing, not talking. If your written English is better than your spoken English, this is the door to walk through.",
        "offerSlug": "back-office-representative-english-chat-email-and-outbound-calls"
      },
      {
        "title": "Telesales agent, English (US accounts)",
        "employer": "Confidential Company",
        "location": "Cairo, Nasr City",
        "pay": "EGP 12,000 per month, plus commission",
        "note": "The smallest base here, and the commission is the real job. Ask what the average commission was for the last three months.",
        "offerSlug": "telesales-agent-english-us-accounts"
      }
    ],
    "useful": {
      "heading": "Gross, net, and the question that settles it",
      "blocks": [
        {
          "type": "p",
          "text": "Gross (إجمالي) is the number before anything is taken out. Net (صافي) is the number that reaches your bank account. The gap between them is income tax and your share of social insurance. It is not a trick, and it is not small."
        },
        {
          "type": "p",
          "text": "So a 20,000 gross offer and a 16,000 net offer can be much closer than they look, and sometimes the net one is the better offer. You cannot know until both numbers are in the same language."
        },
        {
          "type": "h3",
          "text": "Three questions for the first call"
        },
        {
          "type": "ul",
          "items": [
            "\"Is that figure gross or net?\" Ask early. A recruiter who cannot answer is telling you something too.",
            "\"What is the expected net for a full month, with no overtime and no commission?\" That is the number you budget with, not the headline.",
            "\"Is the shift allowance inside that figure or on top of it?\" Accounts that run nights and weekends often pay an allowance for it. Inside and on top are different offers."
          ]
        },
        {
          "type": "p",
          "text": "\"Up to\" is the fourth language. It means the top of a band, and new hires usually start below the top. Ask where in the band you would start, and what moves you up."
        },
        {
          "type": "callout",
          "text": "One rule to keep: never compare a gross number with a net number. Convert first, then decide. If an employer will not say which one they quoted, treat it as gross."
        }
      ]
    },
    "closing": [
      {
        "type": "p",
        "text": "Next Sunday: how to spot a fake recruiter in under a minute, and the three requests that should end the conversation."
      },
      {
        "type": "p",
        "text": "One thing before you go. Apply to one role today rather than five on Thursday. The person listening to your voice note can hear the difference between someone who wants this job and someone who wants any job."
      }
    ]
  }
];
// ─── end newsletter issues ───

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

export const config = {
  runtime: "nodejs",
};

/**
 * Server-renders the head of a public role page so crawlers get real HTML:
 * title, description, canonical, Open Graph, Twitter card and JobPosting
 * structured data, all before any JavaScript runs. The SPA then hydrates on top.
 *
 * Rewritten from /offers/:slug in vercel.json. Unknown or closed roles get a
 * real 404 so dead listings drop out of search results instead of looking alive.
 */

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function requestOrigin(req: VercelRequest): string {
  // Set SITE_ORIGIN once the real domain is live; otherwise the request's own host,
  // so structured data is always absolute and always self-referential.
  const configured = process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN;
  if (configured) return configured.replace(/\/+$/, "");
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host =
    (req.headers["x-forwarded-host"] as string) ||
    (req.headers.host as string) ||
    "quickhire-egypt.vercel.app";
  return `${proto}://${host}`;
}

function trimTo(value: string, max: number): string {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** "EGP 18,000 to 20,000 per month, gross" -> {min,max,unit} for baseSalary. */
function parseSalary(text: string | null | undefined): { min?: number; max?: number; unit: string } | null {
  if (!text) return null;
  const raw = String(text);
  if (/discuss|negotiable|tbd/i.test(raw)) return null;
  const numbers = (raw.match(/\d[\d,.]*/g) || [])
    .map((n) => Number(n.replace(/[,.]/g, "")))
    .filter((n) => Number.isFinite(n) && n >= 100);
  if (!numbers.length) return null;
  const unit = /hour|hr/i.test(raw)
    ? "HOUR"
    : /day/i.test(raw)
    ? "DAY"
    : /week/i.test(raw)
    ? "WEEK"
    : /year|annual/i.test(raw)
    ? "YEAR"
    : "MONTH";
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  return numbers.length > 1 ? { min, max, unit } : { min, unit };
}

type OfferRow = {
  id: string;
  slug: string;
  title: string;
  company: string | null;
  location: string | null;
  salary_text: string | null;
  category: string | null;
  language: string | null;
  summary: string | null;
  description: string | null;
  requirements: unknown;
  created_at: string | null;
  updated_at: string | null;
  status: string | null;
};

function buildJobPosting(offer: OfferRow, origin: string, canonical: string) {
  const salary = parseSalary(offer.salary_text);
  const requirements = Array.isArray(offer.requirements)
    ? (offer.requirements as string[]).filter(Boolean)
    : typeof offer.requirements === "string"
    ? String(offer.requirements).split("\n").filter(Boolean)
    : [];

  const descriptionParts = [
    `<p>${escapeHtml(offer.summary || `${offer.title} at ${offer.company || "a QuickHire employer"}.`)}</p>`,
    offer.description ? `<p>${escapeHtml(offer.description)}</p>` : "",
    requirements.length
      ? `<ul>${requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>`
      : "",
    `<p>Apply on QuickHire Egypt with your CV and a short voice note. The hiring team at ${escapeHtml(
      offer.company || "the employer"
    )} listens to the recording and decides.</p>`,
  ].filter(Boolean);

  const isRemote = /remote|work from home|wfh/i.test(`${offer.location || ""} ${offer.title || ""}`);

  const postedAt = offer.created_at ? new Date(offer.created_at) : new Date();
  const validThrough = new Date(postedAt.getTime() + 60 * 24 * 60 * 60 * 1000);

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: trimTo(offer.title, 110),
    description: descriptionParts.join(""),
    identifier: {
      "@type": "PropertyValue",
      name: "QuickHire Egypt",
      value: offer.id,
    },
    datePosted: postedAt.toISOString().slice(0, 10),
    validThrough: validThrough.toISOString(),
    employmentType: "FULL_TIME",
    directApply: true,
    url: canonical,
    hiringOrganization: {
      "@type": "Organization",
      name: offer.company || "QuickHire Egypt employer",
      sameAs: origin,
      logo: `${origin}/quickhire-logo.png`,
    },
    ...(isRemote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "Egypt" },
        }
      : {}),
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: offer.location || "Cairo",
        addressLocality: "Cairo",
        addressRegion: "Cairo Governorate",
        addressCountry: "EG",
      },
    },
    ...(salary
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "EGP",
            value: {
              "@type": "QuantitativeValue",
              ...(salary.min != null ? { minValue: salary.min } : {}),
              ...(salary.max != null ? { maxValue: salary.max } : { value: salary.min }),
              unitText: salary.unit,
            },
          },
        }
      : {}),
    industry: offer.category || "Customer Service",
    occupationalCategory: offer.category || "Customer Service",
    ...(offer.language ? { skills: `${offer.language} language proficiency` } : {}),
  };
}

function replaceMeta(html: string, head: string): string {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta[^>]+name="description"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="robots"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="keywords"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta[^>]+property="og:[^"]+"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="twitter:[^"]+"[^>]*>/gi, "");
  out = out.replace(/<\/head>/i, `${head}\n  </head>`);
  return out;
}

async function baseHtml(origin: string): Promise<string> {
  const res = await fetch(`${origin}/index.html`, { headers: { "cache-control": "no-cache" } });
  if (!res.ok) throw new Error(`index.html ${res.status}`);
  return res.text();
}

// The copy lives in src/lib/ar-copy.ts for the client page. A serverless
// function is bundled on its own, so the same text is carried here as data:
// keeping it in one shared import made every Arabic page answer 500 in
// production while the local build passed.
type ArSection = {
  h2: string;
  paragraphs?: string[];
  bullets?: string[];
  roles?: boolean;
};
type ArPage = {
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: ArSection[];
};

const AR_PAGES: Record<string, ArPage> = {
  "/ar": {
    title: "QuickHire مصر: وظائف كول سنتر وخدمة عملاء بمرتب مكتوب",
    description:
      "وظائف كول سنتر وخدمة عملاء وسيلز في القاهرة والجيزة بمرتبات من 12,000 لـ 63,394 جنيه. الشركات بتسمع فويس نوتك بنفسها، والتقديم مجاني للمتقدمين.",
    h1: "لاقي شغل كول سنتر بمرتب مكتوب قبل ما تقدم",
    intro:
      "وظائف خدمة عملاء وسيلز وتلي سيلز في القاهرة والجيزة. كل وظيفة مكتوب فيها المرتب والشيفت، والشركة بتسمع صوتك بنفسها.",
    sections: [
      {
        h2: "٣ خطوات",
        bullets: [
          "اختار وظيفة مرتبها ومكانها مناسبينك.",
          "ارفع الـ CV، ولو حابب سجّل فويس نوت ٦٠ ثانية.",
          "الشركة بتسمعك وترد عليك على واتساب.",
        ],
      },
      {
        h2: "ليه الناس بتقدم من هنا",
        bullets: [
          "المرتب مكتوب في الإعلان قبل ما تقدم: من 12,000 لـ 63,394 جنيه في الشهر، حسب اللغة والشركة.",
          "مفيش رسوم على المتقدمين ومفيش وسطاء: إحنا بناخد فلوسنا من الشركة لما توظفك، مش منك.",
          "الشركة نفسها هي اللي بتسمع الفويس نوت، مش موظف بيعدي على الملفات.",
          "48 وظيفة على الموقع، 35 منهم مفتوحين دلوقتي، و7 لغات.",
        ],
      },
      {
        h2: "الخطوات بالتفصيل",
        paragraphs: [
          "بتختار الوظيفة اللي مرتبها ومكانها والشيفت بتاعها مناسبينك، بترفع الـ CV، وبتملا البيانات في دقيقتين. الفويس نوت اختياري: لو سجلته الشركة بتسمعه بنفسها، ولو ماسجلتوش طلبك بيوصل بالـ CV وإجاباتك.",
          "بعد كده الشركة بتراجع الطلب، ولو ناسبها بتكلمك على واتساب وتحددلك الإنترفيو. كل خطوة بتشوفها في صفحة تتبع الطلب، من غير ما تسأل حد.",
        ],
      },
      {
        h2: "مين بيشوف بياناتك",
        bullets: [
          "الـ CV وإجاباتك والفويس نوت بيتبعتوا للشركة اللي بتقدم عليها بس.",
          "بيانات التواصل بتاعتك بتفضل مع QuickHire لحد ما يتم التوظيف، وبعدها بتوصل للشركة.",
          "مفيش بيع بيانات، ومفيش قوايم بتتبعت لأي حد تاني.",
        ],
      },
      {
        h2: "أسئلة بتتكرر",
        bullets: [
          "التقديم مجاني؟ آه، 100%، ومفيش أي رسوم على المتقدم في أي مرحلة.",
          "لازم أسجل فويس نوت؟ لا، اختياري. ولو سجلت، لازم يكون بين 30 ثانية ودقيقتين.",
          "بتشتغلوا في إيه؟ كول سنتر وخدمة عملاء وسيلز وتلي سيلز وتك سبورت، في القاهرة والجيزة وأونلاين.",
          "أعرف ردي إمتى؟ الشركة بتكلم اللي ناسبها على واتساب، وحالة طلبك بتتحدث في صفحة التتبع أول بأول.",
        ],
      },
    ],
  },
  "/ar/resources": {
    title: "موارد: ازاي تقدم أحسن وتتكلم أحسن | QuickHire",
    description:
      "أربع حاجات بتحدد طلبك في مصر: الفويس نوت، اختبار الإنجليزي الآلي، قراية سطر المرتب، والكلمات اللي في الإعلان. شرح بالعربي من غير حشو.",
    h1: "الحاجات اللي محدش بيشرحها",
    intro:
      "أربع حاجات بتحدد طلبك في سوق الكول سنتر في مصر: الفويس نوت، اختبار الإنجليزي، قراية سطر المرتب، والكلمات اللي في الإعلان. كل واحدة فيهم مشروحة تحت بالعربي.",
    sections: [
      {
        h2: "١. الفويس نوت: الستين ثانية",
        paragraphs: [
          "اللي بيسمعك مش بيصحح قواعدك. بيسأل سؤال واحد: الشخص ده يقدر يمشي كيو باللغة دي من غير ما العميل يطلب حد تاني؟ القرار ده بيتاخد بالودن، وبسرعة.",
          "فالمهم هو اللي بيتسمع: وضوحك، وإنك بتتكلم مع إنسان مش بتقرا، وإنك تقدر تكمّل جملة من غير ما تتوه، ولهجتك مش واقفة في طريق الفهم.",
        ],
        bullets: [
          "قول اسمك والوظيفة اللي بتقدم عليها.",
          "قول أقرب حاجة عملتها للشغل ده، حتى لو مش كول سنتر: بيع، دروس، شغل العيلة، أي حاجة اتعاملت فيها مع ناس ممكن تقول لأ.",
          "قول اللغات اللي تقدر تشتغل بيها ومستواك بصراحة. الإنترفيو هيكتشفها على أي حال.",
          "امتى تقدر تبدأ، وتقدر تشتغل شيفتات ولا لأ.",
          "بلاش تقرا من ورقة: ده بيتسمع في أول تلات ثواني.",
          "بلاش تعتذر عن إنجليزيتك قبل ما تكمّل جملة.",
        ],
      },
      {
        h2: "٢. اختبار الإنجليزي: بيقيس إيه",
        paragraphs: [
          "بعض الشركات بتستخدم اختبار كلام آلي قبل ما حد يسمعك. بتسمع سؤال، بترد بصوتك، والسوفتوير بيقيّم التسجيل. مفيش حد قاعد بيسمعك وقتها.",
          "أشهرهم Versant وSVAR، وفيه نسخة بتعملها الشركة بنفسها زي التقييم الذاتي بتاع Concentrix، غالبًا بكاميرا وسماعة.",
        ],
        bullets: [
          "الطلاقة: بتكمل ولا بتقف كتير، والوقفة في مكانها ولا لأ.",
          "النطق: الكلمة مفهومة ولا لأ، مش لازم تتكلم زي البريطاني.",
          "الاستيعاب: إجابتك بتبيّن إنك فهمت السؤال.",
          "المفردات: بتلاقي الكلمة الصح تحت ضغط الوقت.",
          "استخدم سماعة واقعد في مكان هادي: نص الدرجات اللي بتضيع بتروح للمايك والخلفية.",
          "قبل ما تقدم، اعرف مستواك مجانًا: EF SET للإنجليزي، واختبارات تحديد المستوى من Deutsche Welle للألماني.",
        ],

      },
      {
        h2: "٣. اقرا سطر المرتب",
        paragraphs: [
          "إجمالي (gross) هو الرقم قبل أي خصم. صافي (net) هو اللي بيوصل البنك. الفرق بينهم ضرايب وتأمينات، وحصتك من التأمينات بتتخصم من الإجمالي في مصر.",
          "«لحد ٢٥ ألف» معناها آخر الشريحة، ومحدش بيبدأ من آخرها. اسأل: أنا هبدأ فين في الشريحة، وإيه اللي بيرفعني؟",
          "والكوميشن مش مرتب. الرقم اللي فيه بونص لسه ماكسبتوش هو سقفك، مش راتبك.",
        ],
        bullets: [
          "الرقم ده إجمالي ولا صافي؟",
          "الصافي المتوقع في شهر كامل، من غير أوفر تايم ولا كوميشن، كام؟",
          "بدل الشيفت جوه الرقم ده ولا فوقه؟",
          "التأمينات بتتخصم بكام بالجنيه؟",
        ],
      },
      {
        h2: "٤. كلمات الإعلان",
        bullets: [
          "AHT: متوسط وقت التعامل مع العميل، شامل الكتابة بعد المكالمة.",
          "Adherence: إنك على مكتبك ومسجل دخول في وقت الشيفت.",
          "Shrinkage: نسبة الساعات المدفوعة اللي مش بتشتغل فيها كولات، بسبب بريك أو تدريب أو غياب.",
          "QA: حد بيسمع عينة من مكالماتك وبيقيّمها على تشيك ليست.",
          "CSAT: تقييم العميل للخدمة بعد المكالمة.",
          "FCR: إنك تحل المشكلة من أول مرة من غير ما العميل يتصل تاني.",
          "KPI: الرقم اللي البونص بيتقاس عليه. اسأل إيه هو وحده كام.",
          "COM: كوميشن، نسبة من اللي بتبيعه فوق الأساسي. اسأل بيتدفع امتى.",
          "OTE: الأساسي + الكوميشن لو حققت التارجت. ده مش مرتب.",
        ],
      },
    ],
  },
  "/ar/prep": {
    title: "تحضير الإنترفيو: كلام تقوله في الكول سنتر | QuickHire",
    description:
      "تحضير الإنترفيو بالعربي: مقدمة ستين ثانية، إزاي تهدّي عميل غضبان، جمل بتستخدمها في المكالمة، وأسئلة تسألها انت في الآخر.",
    h1: "ادخل الإنترفيو عارف هتقول إيه",
    intro:
      "أكتر حاجة بتفرق في إنترفيو الكول سنتر إنك تكون سمعت نفسك بتقول الكلام قبل كده. الصفحة دي فيها اللي بتتسأل عليه فعلاً، بالعربي.",
    sections: [
      {
        h2: "المقدمة: ستين ثانية",
        bullets: [
          "ابدأ باسمك والوظيفة: «أنا …، بقدم على وظيفة خدمة العملاء باللغة …».",
          "جملة واحدة عن أقرب خبرة عندك، حتى لو مش كول سنتر.",
          "اللغات اللي بتشتغل بيها ومستواك بصراحة.",
          "إنك متاح للشيفتات، وامتى تقدر تبدأ.",
          "اقفل بجملة واحدة: «محتاج الشغل ده لأني بحب الكلام مع الناس وبعرف أهدّي حد زعلان».",
        ],
      },
      {
        h2: "إزاي تهدّي عميل غضبان",
        bullets: [
          "اسمع للآخر من غير ما تقطع، وبعدين قول: «أنا فاهم إن ده مضايقك، وهحاول أحلها معاك دلوقتي».",
          "متقولش «مش مشكلتي» ولا «ده سياسة الشركة». الاتنين بيولّعوا المكالمة.",
          "اسأل سؤال واحد محدد في المرة: «ممكن تقولي رقم الأوردر؟».",
          "قول اللي هتعمله وامتى: «هبعتلك تأكيد على الإيميل خلال دقايق».",
          "في الآخر اتأكد: «في حاجة تانية أقدر أساعدك فيها؟».",
        ],
      },
      {
        h2: "جمل بتستخدمها كل يوم",
        bullets: [
          "«معاك … من خدمة العملاء، أتكلم مع مين؟»",
          "«ممكن تعيد الرقم تاني بالراحة؟»",
          "«هستأذنك دقيقة أراجع الحساب.»",
          "«خليني ألخصلك اللي فهمته عشان نتأكد إحنا في نفس الصفحة.»",
          "«هحولك للقسم المسؤول، والتحويل هياخد دقيقة.»",
        ],
      },
      {
        h2: "نطقك: مش لازم تتكلم زي الأجنبي",
        paragraphs: [
          "اللي بيتقيّم إن الكلمة تكون مفهومة، مش إنك تتكلم بلكنة معينة. أهّم حاجة: انطق آخر الكلمة، وامشي بسرعة واحدة، وبلاش تاكل الحروف.",
          "تدريب بسيط: سجل نفسك بتقرا فقرة إنجليزي، واسمعلها. لو مش فاهم كلمة وانت اللي قايلها، العميل كذلك.",
        ],
      },
      {
        h2: "أسئلة السلوك: استخدم STAR",
        bullets: [
          "Situation: الموقف في سطر.",
          "Task: المطلوب منك كان إيه.",
          "Action: انت عملت إيه بنفسك (مش الفريق).",
          "Result: النتيجة، ولو رقم أو جملة من العميل.",
        ],
      },
      {
        h2: "أسئلة السيلز",
        bullets: [
          "«عرفت العميل عايز إيه قبل ما تعرض؟» جاوب بمثال: سألت الأول وبعدين عرضت.",
          "«بتتعامل مع الرفض إزاي؟» جاوب إنك بتسأل عن السبب وبتكمل باللي يناسب السبب.",
          "«إيه أصعب تارجت جبته؟» استخدم STAR واذكر الرقم.",
        ],
      },
      {
        h2: "أسئلة تسألها انت",
        bullets: [
          "الشيفتات شكلها إيه، وهل فيه مواصلات؟",
          "التارجت بيتقاس على إيه، وكام واحد في الفريق بيوصله؟",
          "التدريب بياخد قد إيه، وبتتقاضى عليه؟",
          "بعد كام شهر بيبقى فيه مراجعة للراتب؟",
        ],
      },
    ],
  },
  "/ar/about": {
    title: "عن QuickHire: ليه بنسمع الصوت الأول",
    description:
      "QuickHire بدأت من بابين: واحد وأنا مقدّم شغل، وواحد من ناحية الشركة. القصة كاملة، من غير أرقام ولا أسماء شركات.",
    h1: "الصوت هو الإنترفيو",
    intro: "قصة QuickHire في كلام اللي بدأها.",
    sections: [
      {
        h2: "بابين",
        paragraphs: [
          "QuickHire بدأت من بابين.",
          "الأول كان وأنا مقدّم على شغل. التقديم على الكول سنتر في مصر لعبة أرقام: تبعت نفس الـ CV لعشرات الإعلانات، معظمها مش بيرد، واللي بيرد بيقولك تعالى قول نفس الكلام تاني. ومحدش بيسمع صوتك، وهو الحاجة الوحيدة اللي الشغل أصلاً عنها.",
          "التاني كان من الناحية التانية. وأنا بشتغل ريكروتر، نفس المشكلة مقلوبة: مئات الـ CVs شكلها زي بعض، وشورت ليست على التخمين، وإنترفيوهات بتضيع أول دقيقتين فيها لما تكتشف إن الشخص مش قادر يمشي كيو في اللغة اللي الحساب محتاجها.",
          "الاتنين كانوا خسرانين لنفس السبب: الدليل اللي بيحسم الموضوع كان بيوصل متأخر، بعد ما الكل صرف الوقت.",
          "فـ QuickHire بتطلب الصوت الأول. كل طلب بيوصل مع تسجيل باللغة اللي الوظيفة شغالة بيها، بصوت الشخص وبكلامه، جنب الـ CV وإجاباته. الشركة بتسمعه قبل ما تقرر تقابل مين، والمتقدم بيتقيّم على الحاجة اللي فعلاً بتتوقع الشغل، مش على شكل الـ CV.",
          "دي الفكرة كلها. مش عبقرية. هي بس بدري.",
        ],
      },
      {
        h2: "الشغل اللي بنشتغل فيه",
        bullets: [
          "خدمة عملاء داخلة: بترد على ناس بتتصل أو بتكتب الأول.",
          "دعم فني: حل مشاكل المنتج من أول مستوى، تليفون وشات.",
          "سيلز خارج وupselling: بتتصل بعرض، وبتكبر حساب موجود.",
          "تجديد وretention: بتحافظ على عميل بيفكر يمشي.",
          "كولد كولينج وSDR: أول تواصل وبناء pipeline ومواعيد.",
          "باك أوفيس وشات وإيميل: التيكتس والشات وشغل الأدمن.",
        ],
      },
      {
        h2: "اللي إحنا مش بنعمله",
        paragraphs: [
          "مش بناخد فلوس من المتقدمين، ومش بننشر وظيفة مش متأكدين منها، ومش بنلفّ الـ CV على شركات مكتبتهاش.",
        ],
      },
    ],
  },
  "/ar/contact": {
    title: "كلّم QuickHire",
    description: "عندك سؤال عن وظيفة أو طلب أو إعلان، أو عايز توظّف؟ اكتبلنا وهنرد عليك بالإيميل.",
    h1: "كلّمنا",
    intro: "سؤال عن وظيفة، أو طلب سكت، أو إعلان شكله غلط، أو عايز توظّف. كل رسالة بتتقري، وبنرد بالإيميل.",
    sections: [],
  },
  "/ar/offers": {
    title: "وظائف كول سنتر وخدمة عملاء في مصر | QuickHire",
    description:
      "وظائف كول سنتر وخدمة عملاء وسيلز في القاهرة والجيزة، بمرتبات من 12,000 لـ 63,394 جنيه في الشهر. قدّم في دقيقتين بالـ CV، ولو حابب ضيف فويس نوت ٦٠ ثانية، ومفيش أي رسوم على المتقدمين.",
    h1: "وظائف كول سنتر وخدمة عملاء شغالة دلوقتي",
    intro:
      "الوظائف اللي تحت كلها مفتوحة ومحتاجة ناس دلوقتي، مش إعلانات قديمة. كل وظيفة مكتوب فيها المرتب والمكان والشيفت قبل ما تقدم. بعد ما تبعت الـ CV بتاعك، تقدر تسجل فويس نوت ٦٠ ثانية لو حبيت، وفريق التوظيف في الشركة نفسه هو اللي بيسمعه — مش موظف بيفتح ملفات ويعدي عليها.",
    sections: [
      { h2: "", roles: true },
      {
        h2: "إزاي تقرا الإعلان قبل ما تقدم",
        bullets: [
          "المرتب: اتأكد إنه gross ولا net. الفرق بينهم بيوصل لآلاف في الشهر، والإعلان عندنا بيقول أي واحد فيهم.",
          "الشيفت: دوام ثابت ولا روتيتنج، وفيه نقل ولا لأ، وفي أي منطقة.",
          "اللغة: الإعلان بيقول اللغة ومستواها المطلوب، والإنترفيو بيتكلم باللغة دي.",
        ],
      },
      {
        h2: "إزاي بتقدم في دقيقتين",
        bullets: [
          "اختار الوظيفة، وارفع الـ CV بصيغة PDF أو DOCX.",
          "املا بياناتك وأسئلة الشغل، وسجّل فويس نوت ٦٠ ثانية لو حبيت (اختياري).",
          "هتاخد كود ترشيح خاص بيك تقدر تشاركه مع صحابك، وتشوف حالة طلبك في أي وقت من صفحة تتبع الطلب.",
        ],
      },
    ],
  },
  "/ar/jobs/call-center-english": {
    title: "وظائف كول سنتر إنجليزي في مصر 2026 | QuickHire",
    description:
      "وظائف كول سنتر إنجليزي في القاهرة والجيزة بمرتبات من 12,000 لـ 26,400 جنيه حسب مستواك في الإنجليزي. شوف الشروط والشيفتات وقدّم بالـ CV، ولو حابب ضيف فويس نوت ٦٠ ثانية.",
    h1: "وظائف كول سنتر إنجليزي في مصر",
    intro:
      "لو إنجليزيتك كويسة وبتعرف تتكلم مع الناس، الكول سنتر الإنجليزي هو أسرع طريق لشغل بمرتب ثابت في مصر. الشركات في القاهرة الجديدة والمعادي وSmart Village بتوظف على حسابات أوروبية وأمريكية، والمرتب بيتحدد على مستواك في الإنجليزي مش على شهادتك.",
    sections: [
      { h2: "الوظائف الإنجليزي المتاحة دلوقتي", roles: true },
      {
        h2: "المرتب بيتحدد إزاي",
        paragraphs: [
          "المرتب في الكول سنتر الإنجليزي بيتحرك على ٣ حاجات: مستواك في الإنجليزي، الشركة، ونوع الحساب.",
        ],
        bullets: [
          "من 12,000 لـ 15,200 جنيه: حسابات شركات الاتصالات في المعادي، شيفتات ثابتة أو متغيرة، وده المدخل الطبيعي لو خبرتك قليلة.",
          "من 18,000 لـ 20,000 جنيه: حسابات BPO عالمية، وبتطلب مستواك B2 على الأقل.",
          "من 20,300 لـ 26,400 جنيه: حسابات BPO في Maadi Technology Park، المرتب بيتحدد على مستوى الإنجليزي نفسه (B1/B2/C1) وبتزيد مع الخبرة.",
        ],
      },
      {
        h2: "الشيفتات والمواصلات",
        paragraphs: [
          "معظم الوظائف شيفتات متغيرة (rotational) وفيها شيفتات ليلية، لأن العملاء في أوروبا وأمريكا. الشركات بتوفر مواصلات من نقاط تجمع ثابتة، وبعضها بيوفر أكل في الشيفت الليلي.",
        ],
      },
      {
        h2: "الشروط",
        bullets: [
          "إنجليزي B2 لـ C1 (بتتكلم وتتفهم في التليفون)",
          "خريج أو حتى لو مش مكمّل، الشركات بتقبل",
          "الجنسية المصرية",
          "السن 45 سنة أو أقل",
        ],
      },
      {
        h2: "إزاي بتقدم",
        bullets: [
          "اختار الوظيفة اللي مرتبها ومكانها مناسبينك.",
          "ارفع الـ CV بتاعك PDF، واملا بياناتك في دقيقتين.",
          "سجّل فويس نوت ٦٠ ثانية بالإنجليزي لو حبيت. ده اللي فريق التوظيف بيسمعه قبل أي حاجة.",
        ],
      },
      {
        h2: "أسئلة بتتكرر",
        bullets: [
          "محتاج خبرة؟ مش كل الوظائف. في وظائف مكتوب عليها «بدون خبرة» وبتدربك من الأول.",
          "المرتب صافي ولا إجمالي؟ مكتوب في كل إعلان. «صافي» يعني اللي بيوصلك، «إجمالي» يعني قبل الضرايب والتأمينات.",
          "في مواصلات؟ في أغلب الوظائف، ومكتوبة في تفاصيل كل وظيفة.",
          "أقدر أقدم وأنا طالب؟ أيوه، بس راجع الشيفتات الأول، لأن أغلبها مش مناسب لمحاضرات الصبح.",
          "الشغل أونلاين؟ الوظائف الإنجليزي المتاحة دلوقتي كلها من مقر الشركة، مش من البيت.",
        ],
      },
    ],
  },
  "/ar/jobs/call-center-languages": {
    title: "وظائف كول سنتر لغات في مصر: ألماني، فرنساوي، إسباني، إيطالي، هولندي",
    description:
      "مرتبات كول سنتر اللغات في مصر من 24,000 لـ 63,394 جنيه في الشهر. وظائف ألماني وفرنساوي وإسباني وإيطالي وهولندي وبورتوغالي في القاهرة والجيزة، والمستوى المطلوب غالبًا B2.",
    h1: "وظائف كول سنتر لغات في مصر",
    intro:
      "أعلى مرتبات الكول سنتر في مصر مش للناس اللي عندها واسطة، هي لأي حد بيتكلم لغة أوروبية. الهولندي والألماني بيدفعوا أكتر من ضعف الإنجليزي، والشركات بتوظف على حساباتها في أوروبا من القاهرة.",
    sections: [
      {
        h2: "المرتب في كل لغة",
        paragraphs: [
          "الأرقام دي من إعلانات شغالة على QuickHire يوم 13 ديسمبر 2026، والمرتب بيتوقف على الشركة والمستوى والشيفت.",
        ],
        bullets: [
          "هولندي: من 45,000 لـ 63,394 جنيه — 4 وظائف شغالة في المعادي وSmart Village والقاهرة الجديدة. أعلى رقم في السوق.",
          "ألماني: من 31,000 لـ 48,500 جنيه — 4 وظائف في القاهرة الجديدة وSmart Village والمعادي، وفي شيفت صباحي ثابت.",
          "بورتوغالي: من 27,600 لـ 42,000 جنيه — وظيفتين في Smart Village والقاهرة الجديدة.",
          "إسباني: من 25,200 لـ 38,000 جنيه — 5 وظائف في القاهرة الجديدة وSmart Village والمعادي ومصر الجديدة.",
          "إيطالي: من 24,000 لـ 33,428 جنيه — 3 وظائف في القاهرة الجديدة والمعادي.",
          "فرنساوي: من 25,000 لـ 32,700 جنيه — 4 وظائف في القاهرة الجديدة وSmart Village والمعادي، وفي شيفت صباحي ثابت.",
        ],
      },
      {
        h2: "المستوى المطلوب إيه بالظبط",
        bullets: [
          "B1: بتفهم معظم اللي بيتقال، وبتعرف تعبّر عن نفسك بس بتبطأ شوية. الشركات بتقبل B1 في الألماني والفرنساوي بمرتب أقل من C1.",
          "B2: بتتكلم بطلاقة كفاية لشغل مع عميل، وده المستوى اللي أغلب الوظائف بتطلبه.",
          "C1: بتتكلم بسهولة وبتفهم اللهجة، وده اللي بياخد أعلى مرتب في نفس الوظيفة.",
          "مش لازم شهادة. الاختبار اللي بيفرق هو الفويس نوت اللي هتسجله.",
        ],
      },
      { h2: "الوظائف المتاحة دلوقتي", roles: true },
      {
        h2: "أسئلة بتتكرر",
        bullets: [
          "أقل مستوى بتقبلوه إيه؟ B1 في الألماني والفرنساوي والإسباني، وبعض الوظائف بتطلب B2.",
          "الشغل من الشركة ولا من البيت؟ الوظائف المتاحة دلوقتي كلها من مقر الشركة في القاهرة أو الجيزة.",
          "في تدريب؟ أيوه، كل الوظائف فيها تدريب مدفوع على الحساب والأنظمة.",
          "المرتب إجمالي ولا صافي؟ الأرقام اللي فوق إجمالي إلا لو مكتوب غير كده في الإعلان.",
        ],
      },
    ],
  },
  "/ar/jobs/telesales": {
    title: "وظائف تلي سيلز في مصر 2026 | مرتب وعمولة وقدّم من غير خبرة",
    description:
      "وظائف تلي سيلز في القاهرة بمرتبات من 12,000 جنيه وعمولة، شيفتات ثابتة وبعضها لحسابات أمريكية. اعرف يعني إيه تلي سيلز وإزاي بتقدم في دقيقتين.",
    h1: "وظائف تلي سيلز في مصر",
    intro:
      "التلي سيلز هو إنك إنت اللي بتبدأ المكالمة، مش بتستقبل شكوى. بتكلم عميل تعرض عليه حاجة أو تجدد له اشتراك، ومرتبك فيه جزء ثابت وجزء عمولة على اللي بتبيعه.",
    sections: [
      {
        h2: "تلي سيلز يعني إيه؟",
        paragraphs: [
          "في الكول سنتر العادي العميل هو اللي بيكلمك. في التلي سيلز إنت اللي بتكلمه، من قايمة عملاء الشركة بتديهالك. الشغل كله مكالمات صادرة (outbound)، وبتحتاج تقنع في أول دقيقة.",
        ],
      },
      {
        h2: "المرتب والعمولة",
        paragraphs: [
          "المرتب الثابت بيبدأ من 12,000 جنيه، وفوقه عمولة أو بونص على التارجت. العمولة بتختلف من شركة لشركة وبتتكتب في الإعلان. اسأل في المقابلة عن التارجت الشهري.",
        ],
      },
      {
        h2: "الشيفتات",
        paragraphs: [
          "في شيفتات ثابتة، وفي شيفتات لحسابات أمريكية من 3 العصر لـ 11 بالليل، وفي وظائف بتبقى فيها السبت والأحد أجازة.",
        ],
      },
      {
        h2: "الشروط",
        bullets: [
          "إنجليزي متوسط لـ كويس في أغلب الوظائف",
          "بتعرف تتكلم مع الناس من غير ما تتوتر",
          "خريج أو طالب، حسب الوظيفة",
          "مفيش خبرة مطلوبة في وظائف كتير",
        ],
      },
      {
        h2: "أسئلة بتتكرر",
        bullets: [
          "محتاج إنجليزي؟ في وظائف لحسابات مصرية وعربية مش محتاجة إنجليزي، وفي وظائف لحسابات أمريكية محتاجة إنجليزي كويس.",
          "في عمولة؟ في أغلب الوظائف، ومكتوبة في الإعلان.",
          "الشغل من البيت؟ مش في الوظائف المتاحة دلوقتي، كلها من الشركة.",
          "أقدر أشتغل وأنا طالب؟ في وظائف بشيفتات مسائية ممكن، بس راجع مواعيد المحاضرات.",
        ],
      },
    ],
  },
  "/ar/salaries": {
    title: "مرتب كول سنتر في مصر 2026: أرقام حقيقية حسب اللغة والمستوى",
    description:
      "مرتب كول سنتر في مصر باللغة والمستوى: إنجليزي من 12,000، ألماني لـ 48,500، هولندي لـ 63,394 جنيه في الشهر. جدول بأرقام من إعلانات شغالة ومصدر كل رقم.",
    h1: "مرتب كول سنتر في مصر: الأرقام الحقيقية",
    intro:
      "الأرقام اللي تحت مش تقديرات ولا كلام من جروبات فيسبوك. دي المرتبات المكتوبة في إعلانات شغالة على QuickHire يوم 13 ديسمبر 2026، ومصدرها الشركات نفسها.",
    sections: [
      {
        h2: "ليه الألماني والهولندي بيدفعوا أكتر من الإنجليزي؟",
        paragraphs: [
          "مش لأن الشغل أصعب، لأن عدد الناس اللي بتتكلم هولندي في مصر قليل جدًا والشركات محتاجة تغطي حساباتها في أوروبا. العرض والطلب. نفس السبب بيخلي الشركة تدفع أكتر للي بيتكلم ألماني.",
        ],
      },
      {
        h2: "المرتب بيزيد إمتى؟",
        bullets: [
          "بعد 6 لـ 12 شهر خبرة، لما تتنقل من حساب بسيط لحساب فيه مبيعات أو دعم فني.",
          "لما تطلع مستوى في اللغة (من B2 لـ C1) وده بيبان في الاختبار الداخلي.",
          "لما تتنقل من شركة لشركة، وده أسرع طريق لزيادة حقيقية.",
        ],
      },
      {
        h2: "أسئلة بتتكرر",
        bullets: [
          "هل المرتبات دي مضمونة؟ دي أرقام إعلانات شغالة في التاريخ المكتوب فوق، وممكن تتغير. كل وظيفة في /ar/offers مكتوب فيها الرقم الحالي.",
          "في بونص؟ في وظائف فيها بونص أداء، ومكتوب في الإعلان.",
          "الشركات بتوفر مواصلات؟ أغلبها، ومكتوب في تفاصيل كل وظيفة.",
        ],
      },
    ],
  },
};

// Arabic pages: the copy is the Arabic pack's, verbatim, and it lives in one
// module shared with the client page so the two cannot drift apart.
const AR_FONT_LINK =
  '<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" />';

function arabicTwinOf(path: string): string {
  if (path === "/ar") return "/";
  if (path === "/ar/offers") return "/offers";
  return "/offers";
}

function arabicHead(path: string, origin: string, meta: ArPage): string {
  const canonical = `${origin}${path}`;
  const englishTwin = `${origin}${arabicTwinOf(path)}`;
  return `    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(englishTwin)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="ar_EG" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    ${AR_FONT_LINK}`;
}

/** The Arabic text a crawler must see in the first HTML, before any JavaScript. */
function arabicPrerender(page: ArPage, offersHtml: string): string {
  const sections = page.sections
    .map((section) => {
      if (section.roles) return offersHtml;
      const body = [
        ...(section.paragraphs ?? []).map((t) => `<p style="color:#c9c9c9;line-height:1.9;margin:0 0 12px">${escapeHtml(t)}</p>`),
        section.bullets?.length
          ? `<ul style="padding-inline-start:20px;line-height:2;color:#e6e6e6">${section.bullets
              .map((t) => `<li>${escapeHtml(t)}</li>`)
              .join("")}</ul>`
          : "",
      ].join("");
      return `${section.h2 ? `<h2 style="font-size:20px;margin:26px 0 10px">${escapeHtml(section.h2)}</h2>` : ""}${body}`;
    })
    .join("");
  return `<div dir="rtl" lang="ar" style="font-family:'Cairo',system-ui,sans-serif;background:#0b0b0b;color:#fff;min-height:100vh;padding:32px 20px">
  <main style="max-width:900px;margin:0 auto">
    <h1 style="font-size:30px;line-height:1.35;margin:0 0 16px">${escapeHtml(page.h1)}</h1>
    <p style="color:#c9c9c9;line-height:1.9;margin:0 0 20px">${escapeHtml(page.intro)}</p>
    ${sections}
    <p style="margin-top:28px;color:#9a9a9a;font-size:13px">مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها</p>
  </main>
</div>`;
}

const STATIC_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Sales & Call Center Jobs in Egypt | QuickHire",
    description:
      "Apply once with your CV and a short voice note. The hiring team listens and decides. Sales, call centre and support roles across Egypt.",
  },
  "/offers": {
    title: "Live Sales & Call Center Jobs in Egypt | QuickHire",
    description:
      "Sales, call center and support roles open now in Cairo, Giza and remote. Apply once with your CV and a voice note.",
  },
  "/how-it-works": {
    title: "How QuickHire Works: Apply Once, Get Hired",
    description:
      "One application, your CV and a voice note. Here is exactly what happens after you apply, and how the hiring team reaches you.",
  },
  "/employer": {
    title: "Hire Sales & Call Center Staff in Egypt | QuickHire",
    description:
      "Post a role free, hear every candidate's voice note, and pay a fixed fee only when you hire. Scoped pipeline and simple billing.",
  },
  "/salaries": {
    title: "What call centre and sales roles pay in Egypt, by language | QuickHire",
    description:
      "The pay written on every role on the QuickHire board, grouped by the language the account runs in. Our own figures, from our own listings, with the date they were read.",
  },
  "/resources": {
    title: "Resources: apply better, interview better | QuickHire",
    description:
      "Short, practical guides for Egyptian call centre and sales applicants: the voice note, the automated voice test, reading a pay line, and the words on an advert.",
  },
  "/resources/voice-note": {
    title: "How to record the voice note that gets you the call | QuickHire",
    description:
      "What a recruiter hears in the first minute of a call centre application, what to say in your recording, and what to cut.",
  },
  "/resources/voice-test": {
    title: "What the automated English voice test actually scores | QuickHire",
    description:
      "Versant and SVAR style tests, the Concentrix self-assessment, and the free level checks worth taking before you apply.",
  },
  "/resources/pay-line": {
    title: "Gross, net and up to: how to read a call centre salary | QuickHire",
    description:
      "The three languages employers use for pay, the deductions that sit between gross and net, and how to compare two offers honestly.",
  },
  "/resources/advert-words": {
    title: "AHT, KPI, CSAT and the rest: the words on a call centre advert | QuickHire",
    description:
      "The abbreviations on an Egyptian call centre advert, in plain language, so you can read an offer before you sign it.",
  },
  "/about": {
    title: "About QuickHire: why we start with your voice",
    description:
      "Egypt hires call centre and sales staff on a CV and a short conversation. QuickHire exists so the hiring team hears the person before it decides who to call.",
  },
  "/contact": {
    title: "Contact QuickHire",
    description:
      "Write to QuickHire about a role, an application, a listing or hiring. We read every message and answer by email.",
  },
  "/privacy": {
    title: "Privacy Policy & Terms | QuickHire Egypt",
    description:
      "What QuickHire collects, how your CV and voice recording are stored, who can see them, and how to ask for deletion.",
  },
  "/referrals": {
    title: "Referral Program: Earn Cash for Referrals | QuickHire",
    description:
      "Share a role, and earn a cash bounty when your friend is hired. How the program works and how you get paid.",
  },
  "/prep": {
    title: "Free Interview Prep for Sales & Support Jobs | QuickHire",
    description:
      "Practice scripts, English fluency drills and interview scenarios for Egyptian sales and call centre roles.",
  },
  "/newsletter": {
    title: "The QuickHire Letter: weekly sales and call centre jobs in Egypt",
    description:
      "One short letter every Sunday: the sales and call centre roles worth applying to in Egypt, with the pay copied exactly as the employer gave it.",
  },
};

function notFoundPage(origin: string, slug: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Role closed or not found | QuickHire Egypt</title>
<link rel="canonical" href="${origin}/offers" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><h1 style="font-size:28px;margin:0 0 12px">This role is closed or no longer available</h1>
<p style="color:#a1a1aa;max-width:32rem;margin:0 auto 24px">The listing you followed, ${escapeHtml(
    slug
  )}, is not accepting applications. Other roles are open right now.</p>
<a href="/offers" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">Browse open roles</a></div>
</body></html>`;
}

type NewsletterIssueRow = {
  number: number;
  slug: string;
  publishedAt: string;
  title: string;
  dek: string;
  roles: { title: string; employer: string; location: string; pay: string }[];
};

const NEWSLETTER_ISSUES = NEWSLETTER_ISSUE_DATA as unknown as NewsletterIssueRow[];

function newsletterSupabase() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    "";
  return createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false } });
}

function newsletterPage(origin: string, copy: { title: string; body: string; actionLabel: string; actionHref: string }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(copy.title)} | QuickHire Egypt</title>
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px">
<div style="max-width:32rem;text-align:center">
<div style="font-size:13px;letter-spacing:2px;color:#b6ff2e;font-weight:700;margin-bottom:18px">QUICKHIRE EGYPT</div>
<h1 style="font-size:26px;line-height:1.3;margin:0 0 14px;color:#fff">${escapeHtml(copy.title)}</h1>
<p style="color:#a1a1aa;line-height:1.65;margin:0 0 26px">${escapeHtml(copy.body)}</p>
<a href="${escapeHtml(copy.actionHref)}" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:13px 22px;border-radius:12px;text-decoration:none">${escapeHtml(copy.actionLabel)}</a>
</div></body></html>`;
}

function issueNotFoundPage(origin: string, slug: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Issue not found | QuickHire Egypt</title>
<link rel="canonical" href="${origin}/newsletter" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><h1 style="font-size:28px;margin:0 0 12px">That issue does not exist</h1>
<p style="color:#a1a1aa;max-width:32rem;margin:0 auto 24px">${escapeHtml(
    slug
  )} is not one of the published issues. Every issue we have sent is in the archive.</p>
<a href="/newsletter" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">Open the archive</a></div>
</body></html>`;
}

function buildIssueHead(issue: NewsletterIssueRow, origin: string, canonical: string): string {
  const image = `${origin}/og-image.png`;
  const description = trimTo(issue.dek, 155);
  const number = String(issue.number).padStart(2, "0");
  const blogPosting = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: issue.title,
    description,
    datePublished: `${issue.publishedAt}T06:00:00+02:00`,
    dateModified: `${issue.publishedAt}T06:00:00+02:00`,
    url: canonical,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    isPartOf: {
      "@type": "Periodical",
      name: "The QuickHire Letter",
      url: `${origin}/newsletter`,
    },
    issueNumber: number,
    inLanguage: "en",
    author: { "@type": "Organization", name: "QuickHire Egypt", url: origin },
    publisher: {
      "@type": "Organization",
      name: "QuickHire Egypt",
      url: origin,
      logo: { "@type": "ImageObject", url: `${origin}/quickhire-logo.png` },
    },
    about: issue.roles.map((role) => ({
      "@type": "JobPosting",
      title: role.title,
      hiringOrganization: { "@type": "Organization", name: role.employer },
      jobLocation: { "@type": "Place", address: role.location },
    })),
  };

  return `    <title>${escapeHtml(`Issue ${number}: ${issue.title} | QuickHire Letter`)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(issue.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="article:published_time" content="${escapeHtml(issue.publishedAt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(issue.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${JSON.stringify(blogPosting).replace(/</g, "\\u003c")}</script>`;
}

// The employer's title stays as written; an Arabic role name goes in front of it
// so an Arabic search can find the page. Mirrors src/lib/ar-role-names.ts, which
// this bundle cannot import.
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

function arabicRoleName(offer: OfferRow): string {
  // The title first, then the category: a broad category must not relabel a role
  // whose own title is more specific.
  for (const source of [offer.title ?? "", offer.category ?? ""]) {
    for (const [re, name] of AR_ROLE_RULES) if (re.test(source)) return name;
  }
  return "وظيفة";
}

function arabicOfferHead(offer: OfferRow, origin: string): string {
  const ar = `${origin}/ar/offers/${offer.slug}`;
  const en = `${origin}/offers/${offer.slug}`;
  const roleName = arabicRoleName(offer);
  const base = `${roleName} — ${offer.title}`;
  const title = `${base} | QuickHire`.length <= 65 ? `${base} | QuickHire` : base;
  const description = trimTo(
    `${roleName} — ${offer.title} في ${offer.company || "شركة على QuickHire"}${offer.location ? ` — ${offer.location}` : ""}. الإعلان منشور زي ما الشركة كتبته، والتقديم على QuickHire.`,
    155
  );
  const image = `${origin}/og-image.png`;
  return `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(ar)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(ar)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(en)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(en)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="ar_EG" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:url" content="${escapeHtml(ar)}" />
    <meta property="og:title" content="${escapeHtml(offer.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(offer.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;
}

/**
 * The no-JS / crawler view of an Arabic role page. The advert body is the
 * employer's own text, untouched; only the frame around it is Arabic.
 */
function arabicOfferBody(offer: OfferRow): string {
  const requirements = Array.isArray(offer.requirements) ? offer.requirements.filter(Boolean) : [];
  const chips = [offer.location, offer.salary_text].filter(Boolean) as string[];
  const onHold = String(offer.status || "") === "on_hold";
  return `<div style="max-width:820px;margin:0 auto;padding:40px 20px;font-family:'Cairo',system-ui,sans-serif;color:#fff">
  <a href="/ar/offers" style="color:#b6ff2e;text-decoration:none;font-size:14px">→ رجوع لكل الوظائف</a>
  <h1 style="font-size:32px;line-height:1.4;margin:20px 0 8px">${escapeHtml(String(offer.title || ""))}</h1>
  <div style="color:#a1a1aa;font-size:16px">${escapeHtml(String(offer.company || ""))}</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin:18px 0">
    ${chips
      .map(
        (c) =>
          `<span style="border:1px solid #262626;border-radius:12px;padding:6px 12px;font-size:14px">${escapeHtml(c)}</span>`
      )
      .join("")}
  </div>
  <p style="color:#a1a1aa;font-size:13px;line-height:1.9;margin:0 0 24px">الإعلان منشور زي ما الشركة كتبته. عناوين الأقسام بالعربي، والتفاصيل بكلام الشركة نفسه.</p>
  ${
    onHold
      ? '<div style="border:1px solid #f59e0b55;background:#f59e0b1a;border-radius:12px;padding:14px;color:#fcd34d;font-weight:700">التقديم متوقف مؤقتًا على الوظيفة دي لحد ما المقابلات تخلص.</div>'
      : `<a href="/ar/offers/${escapeHtml(offer.slug)}/apply" style="display:inline-block;background:#b6ff2e;color:#0b0b0b;font-weight:800;border-radius:12px;padding:14px 24px;text-decoration:none">قدّم على الوظيفة</a>`
  }
  <h2 style="font-size:20px;margin:32px 0 10px">عن الوظيفة</h2>
  <div style="white-space:pre-line;color:#d4d4d8;font-size:15px;line-height:2">${escapeHtml(String(offer.description || ""))}</div>
  ${
    requirements.length
      ? `<h2 style="font-size:20px;margin:32px 0 10px">متطلبات المتقدم</h2><ul style="color:#d4d4d8;font-size:15px;line-height:2;padding-inline-start:20px">${requirements
          .map((r) => `<li>${escapeHtml(String(r))}</li>`)
          .join("")}</ul>`
      : ""
  }
</div>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = requestOrigin(req);
  const slug = String((req.query?.slug as string) || "").trim();
  // The Arabic twin of a role page is the same record with its own head, its own
  // canonical and an RTL document. The advert itself stays in the employer's words.
  const isAr = String((req.query?.ar as string) || "") === "1";

  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");

  // The newsletter list is confirmed and left from here: one link in the inbox,
  // one click, no account and no table to keep.
  const newsletterAction = String((req.query?.newsletter as string) || "").trim();

  // Whether the letter can actually be delivered. The home page asks this before
  // it offers the signup at all: collecting addresses that can never be written
  // to is worse than not asking.
  if (newsletterAction === "status") {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ enabled: emailDeliversToAnyone() });
    return;
  }

  // An address that left the list is never quietly put back. This is the
  // deliberate second step: the person presses it and then confirms by email.
  if (req.method === "POST" && newsletterAction === "resubscribe") {
    res.setHeader("Cache-Control", "no-store");
    let payload: any = {};
    try {
      payload = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    } catch {
      payload = {};
    }
    const address = String(payload?.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
      res.status(400).json({ error: "That address does not look right. Check it and try again." });
      return;
    }
    if (!emailDeliversToAnyone()) {
      res.status(503).json({
        state: "unavailable",
        error: "The letter is not open for signups yet. The past issues are free to read in the archive.",
      });
      return;
    }
    try {
      const list = newsletterSupabase();
      const restored = await newsletterReopen(list, address, "home-page-return");
      if (!restored.ok || !restored.token) {
        console.warn("[QuickHire Newsletter] reopen failed:", restored.error);
        res.status(502).json({ error: "We could not set that up. Try again in a minute." });
        return;
      }
      const confirm = newsletterConfirmEmail({ email: address, origin, token: restored.token });
      const sent = await sendEmail({ to: address, ...confirm });
      if (!sent.ok) {
        res.status(502).json({
          error: "We could not send the confirmation. Try again in a minute.",
          state: "send_failed",
        });
        return;
      }
      res.status(200).json({ state: "confirmation_sent" });
      return;
    } catch (err) {
      console.error("[QuickHire Newsletter] resubscribe failed", err);
      res.status(502).json({ error: "We could not set that up. Try again in a minute." });
      return;
    }
  }

  // Signup from the home page. Double opt-in: this only sends the confirmation.
  if (req.method === "POST" && newsletterAction === "subscribe") {
    res.setHeader("Cache-Control", "no-store");
    let payload: any = {};
    try {
      payload = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    } catch {
      payload = {};
    }
    const address = String(payload?.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
      res.status(400).json({ error: "That address does not look right. Check it and try again." });
      return;
    }
    if (!emailDeliversToAnyone()) {
      res.status(503).json({
        state: "unavailable",
        error: "The letter is not open for signups yet. The past issues are free to read in the archive.",
      });
      return;
    }
    // Every step is guarded: this endpoint is public, so it must always answer
    // with something a person can act on, never a crash.
    let step = "client";
    try {
      const list = newsletterSupabase();
      step = "write";
      const recorded = await newsletterEnsurePending(list, address, "home-page");
      if (!recorded.ok || !recorded.token) {
        if (recorded.error === "unsubscribed") {
          // Nothing was sent and nothing was changed: this address left the list.
          res.status(200).json({ state: "unsubscribed" });
          return;
        }
        console.warn("[QuickHire Newsletter] pending row not written:", recorded.error);
        res.status(502).json({ error: "We could not set that up. Try again in a minute.", step: "write" });
        return;
      }
      step = "mail";
      const confirm = newsletterConfirmEmail({ email: address, origin, token: recorded.token });
      const sent = await sendEmail({ to: address, ...confirm });
      if (!sent.ok) {
        // The row was written but no message left. Say so; never ask somebody to
        // check an inbox nothing was sent to.
        res.status(502).json({
          state: sent.skipped ? "unavailable" : "send_failed",
          error: sent.skipped
            ? "The letter is not open for signups yet. The past issues are free to read in the archive."
            : "We could not send the confirmation. Try again in a minute.",
          step: "mail",
          reason: String(sent.error || "").slice(0, 120),
        });
        return;
      }
      res.status(200).json({ state: "confirmation_sent" });
      return;
    } catch (err) {
      console.error("[QuickHire Newsletter] subscribe failed at", step, err);
      res.status(502).json({
        error: "We could not set that up. Try again in a minute.",
        step,
        reason: err instanceof Error ? err.message.slice(0, 120) : "unknown",
      });
      return;
    }
  }
  if (newsletterAction === "confirm" || newsletterAction === "unsubscribe") {
    const token = String((req.query?.t as string) || "").trim();
    const resolved = token ? await newsletterRowByToken(newsletterSupabase(), token) : null;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (!resolved) {
      res.status(404).send(newsletterPage(origin, {
        title: "That link did not work",
        body: "The link is incomplete or it was cut in half by your email app. Open the newest email from QuickHire and press the button again.",
        actionLabel: "Read the latest issue",
        actionHref: `${origin}/newsletter`,
      }));
      return;
    }
    if (newsletterAction === "confirm") {
      const added = await newsletterConfirmByToken(newsletterSupabase(), token);
      if (!added.ok && added.error === "unsubscribed") {
        res.status(200).send(newsletterPage(origin, {
          title: "You are not on this list",
          body: "This address unsubscribed from the QuickHire letter, and that stays true. Nothing changed. If you did want the letter back, subscribe again from the home page and confirm from the new email.",
          actionLabel: "Back to the jobs",
          actionHref: `${origin}/offers`,
        }));
        return;
      }
      if (!added.ok) {
        res.status(503).send(newsletterPage(origin, {
          title: "We could not finish that",
          body: "Something on our side did not answer. Your link is still good - try it again in a few minutes.",
          actionLabel: "Try again",
          actionHref: `${origin}/newsletter/confirm?t=${encodeURIComponent(token)}`,
        }));
        return;
      }
      const confirmedEmail = added.email || resolved.email;
      const welcome = newsletterWelcomeEmail({ email: confirmedEmail, origin, token });
      await sendEmail({ to: confirmedEmail, ...welcome });
      res.status(200).send(newsletterPage(origin, {
        title: "You are on the list",
        body: "The letter goes out on Sundays. One email, the roles that are open, and the pay as the employer gave it. Every issue has an unsubscribe link that works first time.",
        actionLabel: "Read the latest issue",
        actionHref: `${origin}/newsletter`,
      }));
      return;
    }
    const removed = await newsletterUnsubscribeByToken(newsletterSupabase(), token);
    res.status(removed.ok ? 200 : 503).send(newsletterPage(origin, {
      title: removed.ok ? "You are off the list" : "We could not finish that",
      body: removed.ok
        ? "No more letters. Nothing else changes - your applications are untouched, and you can still track them."
        : "Something on our side did not answer. Try the link again in a few minutes.",
      actionLabel: "Back to the jobs",
      actionHref: `${origin}/offers`,
    }));
    return;
  }

  const requestedPath = String((req.query?.path as string) || "").trim();
  const issueSlug = String((req.query?.issue as string) || "").trim();

  // Newsletter issues: /newsletter/:slug is rewritten here with ?issue=:slug, so the
  // crawler gets real head tags (and BlogPosting data) without a new serverless
  // function. All twelve are spoken for; this rides on the one that already renders
  // every public page.
  if (issueSlug) {
    const issue = NEWSLETTER_ISSUES.find((i) => i.slug === issueSlug);
    if (!issue) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(issueNotFoundPage(origin, issueSlug));
      return;
    }
    const canonical = `${origin}/newsletter/${issue.slug}`;
    try {
      const html = await baseHtml(origin);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(html, buildIssueHead(issue, origin, canonical)));
    } catch (err) {
      console.error("[offer-page] issue base html failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  // Pages that live behind the app shell still deserve their own title, and the
  // private ones must not be indexed at all.
  const privateTitles: { match: (path: string) => boolean; title: string }[] = [
    { match: (path) => path === "/track", title: "Track your application | QuickHire Egypt" },
    { match: (path) => path === "/reset-password", title: "Reset your password | QuickHire Egypt" },
    { match: (path) => path === "/auth", title: "Operations sign-in | QuickHire Egypt" },
    { match: (path) => path.startsWith("/admin"), title: "Admin | QuickHire Egypt" },
    { match: (path) => path.endsWith("/apply"), title: "Apply | QuickHire Egypt" },
    { match: (path) => path.startsWith("/c/"), title: "Candidate dossier | QuickHire Egypt" },
    { match: (path) => path.startsWith("/wave/"), title: "Interview wave | QuickHire Egypt" },
  ];
  const privateMatch = !slug ? privateTitles.find((entry) => entry.match(requestedPath)) : undefined;
  if (!slug && privateMatch) {
    const isPrivate = !["/track"].includes(requestedPath);
    const shellTitle = isAr && requestedPath === "/apply" ? "قدّم على الوظيفة | QuickHire" : privateMatch.title;
    const head = `    <title>${escapeHtml(shellTitle)}</title>
    <meta name="robots" content="${isPrivate ? "noindex, nofollow" : "noindex, follow"}" />
    <meta property="og:title" content="${escapeHtml(shellTitle)}" />`;
    try {
      const html = await baseHtml(origin);
      const shell = isAr ? html.replace(/<html lang="en"/i, '<html lang="ar" dir="rtl"') : html;
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(shell, head));
      return;
    } catch (err) {
      console.error("[offer-page] shell head failed:", err);
      res.status(500).send("Temporarily unavailable.");
      return;
    }
  }

  if (!slug && AR_PAGES[requestedPath]) {
    const meta = AR_PAGES[requestedPath];
    try {
      let offersHtml = "";
      if (meta.sections.some((x) => x.roles)) {
        // The roles keep their English titles: there is no Arabic copy for an
        // individual role yet, and an Arabic page of machine-translated job ads
        // would be worse than none.
        const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
        const { data: rows } = await supabase
          .from("offers")
          .select("slug, title, company, location, salary_text, status")
          .in("status", ["active"])
          .order("created_at", { ascending: false })
          .limit(40);
        offersHtml = `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:12px">${(rows ?? [])
          .map(
            (o: any) =>
              `<li style="border:1px solid #262626;border-radius:14px;padding:14px"><a href="/ar/offers/${escapeHtml(
                String(o.slug || "")
              )}" style="color:#fff;text-decoration:none;font-weight:700">${escapeHtml(
                String(o.title || "")
              )}</a><div dir="ltr" style="color:#9a9a9a;font-size:13px;margin-top:6px;text-align:right">${escapeHtml(
                [o.company, o.location, o.salary_text].filter(Boolean).join("  |  ")
              )}</div></li>`
          )
          .join("")}</ul>`;
      }
      const html = await baseHtml(origin);
      const withHead = replaceMeta(html, arabicHead(requestedPath, origin, meta)).replace(
        /<html lang="en"/i,
        '<html lang="ar" dir="rtl"'
      );
      const withBody = withHead.replace(/<div id="root">\s*<\/div>/i, `<div id="root">${arabicPrerender(meta, offersHtml)}</div>`);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(withBody);
      return;
    } catch (err) {
      console.error("[offer-page] arabic page failed:", err);
      res.status(500).send("Temporarily unavailable.");
      return;
    }
  }

  if (!slug) {
    const meta = STATIC_META[requestedPath || "/"];
    if (!meta) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(notFoundPage(origin, "this page"));
      return;
    }
    const canonical = `${origin}${requestedPath === "/" ? "/" : requestedPath}`;
    const image = `${origin}/og-image.png`;
    // hreflang only counts when both pages point at each other, so the English
    // twin carries the Arabic link back.
    const arabicTwin = requestedPath === "/" ? `${origin}/ar` : requestedPath === "/offers" ? `${origin}/ar/offers` : "";
    const alternateLinks = arabicTwin
      ? `
    <link rel="alternate" hreflang="en" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(arabicTwin)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(arabicTwin)}" />`
      : "";
    const staticHead = `    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />${alternateLinks}
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
    <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;
    try {
      const html = await baseHtml(origin);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(html, staticHead));
    } catch (err) {
      console.error("[offer-page] static base html failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  let offer: OfferRow | null = null;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("offers")
      .select(
        "id, slug, title, company, location, salary_text, category, language, summary, description, requirements, created_at, updated_at, status"
      )
      .eq("slug", slug)
      .in("status", ["active", "on_hold"])
      .maybeSingle();
    offer = (data as OfferRow) || null;
  } catch (err) {
    console.error("[offer-page] offer lookup failed:", err);
  }

  if (!offer) {
    res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(notFoundPage(origin, slug));
    return;
  }

  if (isAr) {
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    try {
      const html = await baseHtml(origin);
      const withHead = replaceMeta(html, arabicOfferHead(offer, origin)).replace(
        /<html lang="en"/i,
        '<html lang="ar" dir="rtl"'
      );
      const withBody = withHead.replace(
        /<div id="root">\s*<\/div>/i,
        `<div id="root">${arabicOfferBody(offer)}</div>`
      );
      res.send(withBody);
    } catch (err) {
      console.error("[offer-page] arabic offer failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  const canonical = `${origin}/offers/${offer.slug}`;
  // Keep the role name whole: a truncated title reads like a broken listing.
  const withSuffix = `${offer.title} | QuickHire`;
  const title = withSuffix.length <= 60 ? withSuffix : offer.title;
  const description = trimTo(
    offer.summary ||
      `${offer.title} at ${offer.company || "a QuickHire employer"} in ${
        offer.location || "Egypt"
      }. Apply with your CV and a short voice note; the hiring team listens and decides.`,
    155
  );
  const image = `${origin}/og-image.png`;
  const jobPosting = buildJobPosting(offer, origin, canonical);

  const arabicTwin = `${origin}/ar/offers/${offer.slug}`;
  const head = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="ar-EG" href="${escapeHtml(arabicTwin)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(offer.title)} at ${escapeHtml(offer.company || "QuickHire")}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(`${offer.title} at ${offer.company || "QuickHire Egypt"}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(offer.title)} at ${escapeHtml(offer.company || "QuickHire")}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${JSON.stringify(jobPosting).replace(/</g, "\\u003c")}</script>`;

  try {
    const html = await baseHtml(origin);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(replaceMeta(html, head));
  } catch (err) {
    console.error("[offer-page] base html failed:", err);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(
      `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />\n${head}\n</head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`
    );
  }
}

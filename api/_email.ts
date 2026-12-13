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

// HMAC without a top-level import: this block is copied into files that already
// import node:crypto under other names, and a second import of the same binding
// would collide.
function emailHmac(key: string, data: string): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require("node:crypto") as typeof import("node:crypto");
  return nodeCrypto.createHmac("sha256", key).update(data).digest("hex");
}

function emailSafeEqual(a: string, b: string): boolean {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require("node:crypto") as typeof import("node:crypto");
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return nodeCrypto.timingSafeEqual(left, right);
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const EMAIL_TIMEOUT_MS = 8000;
const DEFAULT_FROM = "QuickHire <onboarding@resend.dev>";
const DEFAULT_REPLY_TO = "quickhireg@gmail.com";

function emailConfig() {
  const origin = (process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN || "https://quickhire-egypt.vercel.app").replace(/\/$/, "");
  return {
    apiKey: (process.env.RESEND_API_KEY || "").trim(),
    from: (process.env.EMAIL_FROM || "").trim() || DEFAULT_FROM,
    replyTo: (process.env.EMAIL_REPLY_TO || "").trim() || DEFAULT_REPLY_TO,
    origin,
  };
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

function escapeHtml(value: string): string {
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
      parts.push(`<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7">${escapeHtml(block.text)}</p>`);
      textParts.push(block.text, "");
    } else if ("detail" in block) {
      const rows = block.detail
        .map(
          (d) =>
            `<tr><td style="padding:6px 0;font-size:13px;color:#a1a1aa;width:38%">${escapeHtml(d.label)}</td><td style="padding:6px 0;font-size:15px;color:#ffffff;font-weight:600">${escapeHtml(d.value)}</td></tr>`
        )
        .join("");
      parts.push(
        `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;border-top:1px solid #27272a;border-bottom:1px solid #27272a">${rows}</table>`
      );
      textParts.push(block.detail.map((d) => `${d.label}: ${d.value}`).join("\n"), "");
    } else {
      parts.push(
        `<p style="margin:0 0 20px"><a href="${escapeHtml(block.button.href)}" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;font-size:15px;padding:13px 22px;border-radius:12px;text-decoration:none">${escapeHtml(block.button.label)}</a></p>`
      );
      textParts.push(`${block.button.label}: ${block.button.href}`, "");
    }
  }

  const signoff = options.signoff ?? "QuickHire";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(options.heading)}</title></head>
<body style="margin:0;padding:0;background:#08090b">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(options.preheader)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#08090b;padding:28px 16px">
<tr><td align="center">
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#0e1013;border:1px solid #1f2126;border-radius:18px;padding:28px 24px">
<tr><td style="padding-bottom:20px">
<span style="font-size:13px;letter-spacing:2px;color:#b6ff2e;font-weight:700">QUICKHIRE</span>
<span style="font-size:11px;letter-spacing:1.5px;color:#71717a;font-weight:600"> EGYPT</span>
</td></tr>
<tr><td><h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700">${escapeHtml(options.heading)}</h1></td></tr>
<tr><td>${parts.join("")}</td></tr>
<tr><td style="padding-top:8px;font-size:14px;color:#a1a1aa">${escapeHtml(signoff)}</td></tr>
<tr><td style="padding-top:18px;border-top:1px solid #1f2126;font-size:12px;line-height:1.6;color:#71717a">
Reply to this email and a person reads it. QuickHire is free for candidates; employers pay a fee when they hire.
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
}): { subject: string; html: string; text: string } {
  const { origin } = emailConfig();
  const link = trackLink(origin, input.applicationId.slice(-6));
  const { html, text } = renderEmail({
    preheader: `Your application for ${input.roleTitle} is in.`,
    heading: `Your application for ${input.roleTitle} is in`,
    blocks: [
      { text: `Hi ${firstName(input.fullName)},` },
      { text: `Nothing else is needed from you right now. The ${input.company} team reviews applications and QuickHire tells you what happens next.` },
      { detail: [
        { label: "Role", value: input.roleTitle },
        { label: "Reference", value: input.reference },
        { label: "Your code", value: input.applicationId.slice(-6).toUpperCase() },
      ] },
      { text: "Keep the code above. You will need it to open your interview details if one is booked." },
      { button: { label: "See where your application stands", href: link } },
      { text: `If a different role fits you better, everything we have is at ${origin}/offers. Applying takes about two minutes.` },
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
  const when = [input.date, input.time].filter(Boolean).join(" at ");
  const blocks: EmailBlock[] = [
    { text: `Hi ${firstName(input.fullName)},` },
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
    preheader: `Interview booked: ${when}.`,
    heading: `Interview booked: ${input.roleTitle}`,
    blocks,
  });
  return { subject: `Interview booked: ${input.roleTitle}, ${when}`, html, text };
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
      { text: `Hi ${firstName(input.fullName)},` },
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
      { text: `Hi ${firstName(input.fullName)},` },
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

function newsletterSecret(): string {
  return process.env.RESEND_API_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function newsletterToken(email: string, action: "confirm" | "unsubscribe"): string {
  const secret = newsletterSecret();
  if (!secret) return "";
  const payload = `${action}:${email.trim().toLowerCase()}`;
  const sig = emailHmac(secret, `quickhire:newsletter:v1:${payload}`).slice(0, 32);
  return `${Buffer.from(email.trim().toLowerCase()).toString("base64url")}.${sig}`;
}

function newsletterEmailFromToken(token: string, action: "confirm" | "unsubscribe"): string | null {
  const secret = newsletterSecret();
  if (!secret || !token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  let email = "";
  try {
    email = Buffer.from(encoded, "base64url").toString("utf8").trim().toLowerCase();
  } catch {
    return null;
  }
  if (!email || !sig) return null;
  const expected = emailHmac(secret, `quickhire:newsletter:v1:${action}:${email}`).slice(0, 32);
  return emailSafeEqual(expected, sig) ? email : null;
}

function newsletterLinks(origin: string, email: string) {
  const confirm = newsletterToken(email, "confirm");
  const unsubscribe = newsletterToken(email, "unsubscribe");
  return {
    confirmUrl: `${origin}/newsletter/confirm?t=${encodeURIComponent(confirm)}`,
    unsubscribeUrl: `${origin}/newsletter/unsubscribe?t=${encodeURIComponent(unsubscribe)}`,
  };
}

function newsletterConfirmEmail(input: { email: string; origin: string }): { subject: string; html: string; text: string } {
  const { confirmUrl, unsubscribeUrl } = newsletterLinks(input.origin, input.email);
  const { html, text } = renderEmail({
    preheader: "One click and you are on the list.",
    heading: "One click and you are on the list",
    blocks: [
      { text: "You asked for the QuickHire letter: one short email a week with the roles worth your time in Egypt, and the pay exactly as the employer wrote it." },
      { button: { label: "Add me to the list", href: confirmUrl } },
      { text: "If you did not ask for this, ignore it. Nothing happens until you press that button, and we will not write to you again." },
      { text: `Unsubscribe at any time: ${unsubscribeUrl}` },
    ],
  });
  return { subject: "Confirm: the QuickHire letter", html, text };
}

function newsletterWelcomeEmail(input: { email: string; origin: string }): { subject: string; html: string; text: string } {
  const { unsubscribeUrl } = newsletterLinks(input.origin, input.email);
  const { html, text } = renderEmail({
    preheader: "You are on the list.",
    heading: "You are on the list",
    blocks: [
      { text: "The letter goes out on Sundays. One email, the roles that are actually open, and the pay as the employer gave it." },
      { button: { label: "Read the latest issue", href: `${input.origin}/newsletter` } },
      { text: `Unsubscribe whenever you like: ${unsubscribeUrl}` },
    ],
  });
  return { subject: "You are on the QuickHire letter list", html, text };
}

// Resend Contacts. One audience holds the whole list, and the audience is found
// rather than configured: RESEND_AUDIENCE_ID wins when it is set, otherwise the
// account's first audience is used and one is created if there is none. That way
// the list works without another dashboard step.
let cachedAudienceId: string | null = null;

async function resendAudienceId(apiKey: string): Promise<string> {
  const configured = (process.env.RESEND_AUDIENCE_ID || "").trim();
  if (configured) return configured;
  if (cachedAudienceId) return cachedAudienceId;
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
  const list = await fetch("https://api.resend.com/audiences", { headers, signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS) });
  if (list.ok) {
    const body = await list.json().catch(() => ({}));
    const first = Array.isArray(body?.data) ? body.data[0] : null;
    if (first?.id) {
      cachedAudienceId = String(first.id);
      return cachedAudienceId;
    }
  }
  const created = await fetch("https://api.resend.com/audiences", {
    method: "POST",
    headers,
    body: JSON.stringify({ name: "QuickHire letter" }),
    signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
  });
  const createdBody = await created.json().catch(() => ({}));
  if (created.ok && createdBody?.id) {
    cachedAudienceId = String(createdBody.id);
    return cachedAudienceId;
  }
  return "";
}

async function resendContact(action: "add" | "remove", email: string): Promise<{ ok: boolean; error?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) return { ok: false, error: "Email is not configured." };
  const audienceId = await resendAudienceId(apiKey);
  if (!audienceId) {
    console.warn("[QuickHire Newsletter] no Resend audience available; contact not changed.");
    return { ok: false, error: "The list is not set up yet." };
  }
  try {
    const res = await fetch(`https://api.resend.com/audiences/${audienceId}/contacts${action === "remove" ? `/${encodeURIComponent(email)}` : ""}`, {
      method: action === "add" ? "POST" : "DELETE",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: action === "add" ? JSON.stringify({ email, unsubscribed: false }) : undefined,
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      // Already on the list is a success from the person's point of view.
      if (res.status === 409 || /already exists/i.test(body?.message || "")) return { ok: true };
      return { ok: false, error: body?.message || `Provider returned ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

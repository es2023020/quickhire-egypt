import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { clientIp, enforceRateLimits } from "./_ratelimit.js";

export const config = {
  runtime: "nodejs",
};

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

function toLatinDigits(value: string): string {
  // Egyptian keyboards type ٠١٢٣٤٥٦٧٨٩ as often as 0123456789. A number is a
  // number, so the two are folded together before anything is parsed.
  return (value || "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function normalizePhone(raw: string): string {
  const digits = toLatinDigits(raw || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0020")) return "0" + digits.slice(4);
  if (digits.startsWith("20")) return "0" + digits.slice(2);
  return digits;
}

function generateReferralCode(name: string, phone: string, existingCodes: string[]): string {
  const firstWord = (name || "").trim().split(/\s+/)[0] || "";
  const handle = firstWord.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10) || "AMBASSADOR";
  const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
  const tail = cleanPhone.length >= 4 ? cleanPhone.slice(-4) : Math.floor(1000 + Math.random() * 9000).toString();
  const baseCode = `REF-${handle}-${tail}`;
  if (!existingCodes.includes(baseCode)) return baseCode;
  let counter = 2;
  while (existingCodes.includes(`${baseCode}-${counter}`)) counter++;
  return `${baseCode}-${counter}`;
}

function getBountyForOffer(offer?: { title?: string; language?: string | null } | null): number {
  if (!offer) return 1000;
  const lang = (offer.language || "").toLowerCase();
  const title = (offer.title || "").toLowerCase();
  if (lang.includes("dutch") || title.includes("dutch")) return 3500;
  if (lang.includes("german") || title.includes("german")) return 3000;
  if (lang.includes("french") || title.includes("french")) return 2500;
  if (lang.includes("italian") || title.includes("italian")) return 2000;
  return 1000;
}

const AUDIENCES = [
  "candidate-care",
  "candidate-tech",
  "candidate-sales",
  "candidate-retention",
  "candidate-sdr",
  "candidate-backoffice",
  "candidate",
  "employer",
  "other",
];
const contact_MAX_MESSAGE = 4000;
const contact_MAX_NAME = 120;
const contact_MAX_EMAIL = 200;
const contact_MAX_PHONE = 32;

// A person who writes a real message takes more than a couple of seconds and
// does not fill a field they cannot see. Both are cheap to check and cost a
// genuine sender nothing.
const contact_MIN_FILL_MS = 2500;

function contact_text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function contact_validEmail(value: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value);
}

function contact_escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function handleContact(req: VercelRequest, res: VercelResponse, supabase: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();

  // ── Admin read ────────────────────────────────────────────────────────────
  if (req.method === "GET") {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Not signed in." });

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) return res.status(401).json({ error: "Not signed in." });

    const adminEmail = (process.env.ADMIN_EMAIL || "elsayedshoeip70@gmail.com").toLowerCase();
    if ((userData.user.email || "").toLowerCase() !== adminEmail) {
      return res.status(403).json({ error: "Only the QuickHire admin can read messages." });
    }

    const { data, error } = await supabase
      .from("contact_messages")
      .select("id,created_at,name,email,phone,audience,message,source_page,email_status,email_error,read_at,archived_at")
      .order("created_at", { ascending: false })
      .limit(300);

    if (error) {
      // The table arrives with a migration. Until it is applied, say so plainly
      // rather than showing an empty list that looks like "no messages".
      return res.status(200).json({
        ok: false,
        tableReady: false,
        messages: [],
        error: error.message,
      });
    }
    return res.status(200).json({ ok: true, tableReady: true, messages: data ?? [] });
  }

  // ── Admin delete ──────────────────────────────────────────────────────────
  // A message someone sent by mistake, or spam, has to be removable by the
  // admin and by nobody else. Same admin check as the read above.
  if (req.method === "DELETE") {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Not signed in." });

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) return res.status(401).json({ error: "Not signed in." });

    const adminEmail = (process.env.ADMIN_EMAIL || "elsayedshoeip70@gmail.com").toLowerCase();
    if ((userData.user.email || "").toLowerCase() !== adminEmail) {
      return res.status(403).json({ error: "Only the QuickHire admin can delete messages." });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const query = (req.query || {}) as Record<string, unknown>;
    const id = String(body.id || query.id || "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return res.status(400).json({ error: "Which message?" });
    }

    const { data: removed, error: deleteError } = await supabase
      .from("contact_messages")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (deleteError) {
      console.error("[QuickHire Contact] delete failed:", deleteError.message);
      return res.status(500).json({ error: "The message could not be deleted." });
    }
    if (!removed) {
      return res.status(404).json({ error: "That message is not there any more." });
    }
    return res.status(200).json({ ok: true, deleted: (removed as any).id });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  const body = (req.body || {}) as Record<string, unknown>;
  const name = contact_text(body.name, contact_MAX_NAME);
  const email = contact_text(body.email, contact_MAX_EMAIL).toLowerCase();
  const phone = contact_text(body.phone, contact_MAX_PHONE);
  const rawAudience = contact_text(body.audience, 20).toLowerCase();
  const audience = AUDIENCES.includes(rawAudience) ? rawAudience : "other";
  const message = contact_text(body.message, contact_MAX_MESSAGE);
  const sourcePage = contact_text(body.page, 200);
  const honeypot = contact_text(body.website, 200);
  const startedAt = Number(body.started_at || 0);

  // A filled honeypot or an instant submit is a bot. Answer exactly like a
  // success so it learns nothing, and store nothing.
  const tooFast = startedAt > 0 && Date.now() - startedAt < contact_MIN_FILL_MS;
  if (honeypot || tooFast) {
    return res.status(200).json({ ok: true, saved: true, emailed: false });
  }

  const problems: Record<string, string> = {};
  if (name.length < 2) problems.name = "Please write your name.";
  if (!contact_validEmail(email)) problems.email = "Please write an email address we can reply to.";
  if (message.length < 10) problems.message = "Please write a little more so we can help.";
  if (phone && phone.replace(/[^0-9]/g, "").length < 7) problems.phone = "That phone number looks incomplete.";
  if (Object.keys(problems).length) {
    return res.status(400).json({ error: "Please check the highlighted fields.", fields: problems });
  }

  const ip = clientIp(req);
  const limit = await enforceRateLimits(
    supabase as any,
    [
      { scope: "contact-ip", value: ip, limit: 5, windowSeconds: 3600 },
      { scope: "contact-email", value: email, limit: 3, windowSeconds: 3600 },
    ],
    "Too many messages have come from this connection in a short time. Please try again later."
  );
  if (!limit.ok) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ error: limit.message });
  }

  const { data: saved, error: insertError } = await supabase
    .from("contact_messages")
    .insert({
      name,
      email,
      phone: phone || null,
      audience,
      message,
      source_page: sourcePage || null,
      email_status: "pending",
    })
    .select("id,created_at")
    .maybeSingle();

  if (insertError) {
    // The message is not stored, so the person must not be told it was. The
    // address is shown so they can reach a human instead.
    console.error("[QuickHire Contact] insert failed:", insertError.message);
    const tableMissing = /relation .* does not exist|schema cache/i.test(insertError.message);
    return res.status(503).json({
      error: tableMissing
        ? "The message could not be saved yet. Please email quickhireg@gmail.com and we will pick it up there."
        : "The message could not be saved. Please email quickhireg@gmail.com and we will pick it up there.",
    });
  }

  // Notification is best effort. The row already exists, so a provider failure
  // changes nothing for the person who wrote it.
  let emailStatus = "failed";
  let emailError: string | null = null;
  try {
    const result = await sendEmail({
      to: process.env.CONTACT_INBOX || "quickhireg@gmail.com",
      subject: `Contact form: ${name} (${audience})`,
      html: contactMessageEmailHtml({ name, email, phone, audience, message, sourcePage }),
      contact_text: `New contact message\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || "not given"}\nWho: ${audience}\nPage: ${sourcePage || "unknown"}\n\n${message}`,
    });
    if ((result as any)?.ok) {
      emailStatus = "sent";
    } else {
      emailError = String((result as any)?.error || "send failed").slice(0, 300);
    }
  } catch (err) {
    emailError = String((err as Error)?.message || err).slice(0, 300);
  }

  await supabase
    .from("contact_messages")
    .update({ email_status: emailStatus, email_error: emailError })
    .eq("id", (saved as any)?.id);

  return res.status(200).json({ ok: true, saved: true, emailed: emailStatus === "sent", id: (saved as any)?.id });
}

function contactMessageEmailHtml(input: {
  name: string;
  email: string;
  phone: string;
  audience: string;
  message: string;
  sourcePage: string;
}): string {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#71717a;font-size:13px;">${label}</td><td style="padding:6px 0;font-size:14px;color:#18181b;">${contact_escapeHtml(value)}</td></tr>`;
  return `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;">
  <h2 style="font-size:18px;margin:0 0 12px;">New contact message</h2>
  <table style="border-collapse:collapse;">
    ${row("Name", input.name)}
    ${row("Email", input.email)}
    ${row("Phone", input.phone || "not given")}
    ${row("Who", input.audience)}
    ${row("Page", input.sourcePage || "unknown")}
  </table>
  <p style="white-space:pre-wrap;font-size:14px;line-height:1.6;margin-top:16px;color:#18181b;">${contact_escapeHtml(input.message)}</p>
  <p style="font-size:12px;color:#71717a;margin-top:20px;">Reply to ${contact_escapeHtml(input.email)} to answer them.</p>
</div>`;
}


export default async function handler(req: VercelRequest, res: VercelResponse) {
  // The contact form lives here because the project is capped at twelve
  // serverless functions; /api/contact is rewritten to this file in vercel.json.
  if (String(req.url || "").includes("/api/contact")) {
    const contactSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
    return handleContact(req, res, contactSupabase);
  }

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

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false },
  });

  // ── GET: Fetch Ambassador Dashboard from Supabase ──
  if (req.method === "GET") {
    const q = ((req.query?.q as string) || "").trim();
    if (!q) return res.status(400).json({ error: "Query required." });

    const queryUpper = q.toUpperCase();
    const cleanPhone = normalizePhone(q);

    // 1. Find ambassador in `ambassadors` table
    const { data: ambList, error: ambErr } = await supabase.from("ambassadors").select("*");
    if (ambErr) {
      return res.status(500).json({ error: ambErr.message });
    }
    let amb = (ambList ?? []).find((a: any) => {
      const aPhone = normalizePhone(a.phone || "");
      return (
        a.referral_code?.toUpperCase() === queryUpper ||
        (cleanPhone.length >= 8 && aPhone.endsWith(cleanPhone.slice(-8))) ||
        (a.email && a.email.toUpperCase() === queryUpper)
      );
    });

    if (!amb) {
      return res.status(404).json({ error: "Ambassador account not found. Register first to generate your referral code." });
    }

    // 2. Fetch referred applications
    const { data: apps } = await supabase
      .from("applications")
      .select("id, offer_id, full_name, status, pipeline_stage, created_at, referred_by, offer:offers(id, title, company, language)")
      .not("referred_by", "is", null)
      .order("created_at", { ascending: false });

    const ambCode = amb.referral_code.toUpperCase();
    const ambPhoneTail = normalizePhone(amb.phone || "").slice(-8);

    const matchedApps = (apps ?? []).filter((app: any) => {
      const ref = (app.referred_by || "").trim().toUpperCase();
      if (!ref) return false;
      return (
        ref === ambCode ||
        ref.replace("REF-", "") === ambCode.replace("REF-", "") ||
        (ambPhoneTail.length >= 8 && ref.includes(ambPhoneTail))
      );
    });

    let totalEarned = 0;
    let placedCount = 0;
    let inPipeline = 0;

    const stageLabels: Record<string, string> = {
      applied: "CV & Voice Under Review",
      test_invited: "Invited to Language Test",
      test_completed: "Assessment Scored",
      interview_scheduled: "Interview Scheduled",
      interview_done: "Final HR Evaluation",
      offer_pending: "Offer Drafting",
      offer_extended: "Offer Extended 🎉",
      accepted: "Placed & Hired 🚀",
      rejected: "Archived to Pool",
    };

    const referrals = matchedApps.map((app: any) => {
      const offer = Array.isArray(app.offer) ? app.offer[0] || null : app.offer || null;
      const bountyEgp = getBountyForOffer(offer);
      const isHired =
        app.status === "hired" ||
        app.pipeline_stage === "accepted" ||
        app.pipeline_stage === "offer_extended";

      if (isHired) {
        totalEarned += bountyEgp;
        placedCount++;
      } else {
        inPipeline++;
      }

      const parts = (app.full_name || "Candidate").trim().split(" ");
      const nameMasked = parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];

      return {
        id: app.id,
        nameMasked,
        offerTitle: offer?.title || "Sales & Support Specialist",
        company: offer?.company || "Hiring Partner",
        language: offer?.language || "English",
        status: app.status,
        stageLabel: stageLabels[app.pipeline_stage || ""] || "Under Review",
        appliedAt: app.created_at,
        bountyEgp,
        isEligible: isHired,
        bountyStatus: isHired ? "ready_to_pay" : "pending_review",
      };
    });

    // 3. Fetch payouts from `referral_payouts`
    const { data: payoutRows } = await supabase
      .from("referral_payouts")
      .select("*")
      .eq("ambassador_code", amb.referral_code)
      .order("created_at", { ascending: false });

    const payouts = payoutRows ?? [];
    const paidOut = payouts
      .filter((p: any) => p.status === "paid")
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
    const requestedPending = payouts
      .filter((p: any) => p.status === "pending" || p.status === "processing")
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
    const availableBalance = Math.max(0, totalEarned - paidOut - requestedPending);

    return res.status(200).json({
      ok: true,
      ambassador: amb,
      metrics: {
        totalReferred: matchedApps.length,
        inPipeline,
        placedCount,
        totalEarned,
        paidOut,
        availableBalance,
      },
      referrals,
      payouts,
    });
  }

  // ── POST: Register Ambassador or Request Payout ──
  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { action } = body || {};

      if (action === "register") {
        const { name, phone, email, payout_method, payout_account } = body;
        if (!name?.trim() || !phone?.trim()) {
          return res.status(400).json({ error: "Name and mobile phone are required." });
        }

        const cleanPhone = normalizePhone(phone);
        const { data: existingList } = await supabase.from("ambassadors").select("*");
        const existing = (existingList ?? []).find(
          (a: any) =>
            normalizePhone(a.phone || "") === cleanPhone ||
            (email && a.email?.toLowerCase() === email.trim().toLowerCase())
        );

        if (existing) {
          if (payout_account && payout_account !== existing.payout_account) {
            const { data: updated } = await supabase
              .from("ambassadors")
              .update({ payout_account, payout_method: payout_method || existing.payout_method })
              .eq("id", existing.id)
              .select()
              .single();
            return res.status(200).json({ ok: true, ambassador: updated || existing });
          }
          return res.status(200).json({ ok: true, ambassador: existing });
        }

        const existingCodes = (existingList ?? []).map((a: any) => a.referral_code).filter(Boolean);
        const refCode = generateReferralCode(name, cleanPhone, existingCodes);

        const { data: created, error } = await supabase
          .from("ambassadors")
          .insert({
            name: name.trim(),
            phone: cleanPhone,
            email: email?.trim() || null,
            referral_code: refCode,
            payout_method: payout_method || "instapay",
            payout_account: payout_account?.trim() || cleanPhone,
          })
          .select()
          .single();

        if (error) {
          return res.status(500).json({ error: error.message });
        }
        return res.status(200).json({ ok: true, ambassador: created });
      }

      if (action === "request_payout") {
        const { refCode, amount, paymentMethod, walletNumber } = body;
        if (!refCode || !amount || amount <= 0 || !walletNumber?.trim()) {
          return res.status(400).json({ error: "Valid referral code, positive amount, and wallet are required." });
        }

        const { data: amb } = await supabase
          .from("ambassadors")
          .select("*")
          .eq("referral_code", refCode)
          .maybeSingle();

        if (!amb) {
          return res.status(404).json({ error: "Ambassador account not found." });
        }

        const { data: payout, error } = await supabase
          .from("referral_payouts")
          .insert({
            ambassador_id: amb.id,
            ambassador_code: amb.referral_code,
            ambassador_name: amb.name,
            phone: amb.phone,
            amount: Number(amount),
            method: paymentMethod || amb.payout_method,
            wallet: walletNumber.trim(),
            status: "pending",
          })
          .select()
          .single();

        if (error) {
          return res.status(500).json({ error: error.message });
        }

        return res.status(200).json({ ok: true, payout });
      }

      return res.status(400).json({ error: "Unknown action." });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Referral request failed." });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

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

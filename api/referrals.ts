import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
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

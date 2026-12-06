// QuickHire Full-Stack Referral & Ambassador Core Engine (Supabase-Backed via /api/referrals)
import { buildCandidateShareUrl, buildCandidateReferralShareMessage } from "./referral-engine";

export interface AmbassadorAccount {
  id: string;
  name: string;
  phone: string;
  email?: string;
  referral_code: string;
  payout_method: "vodafone_cash" | "instapay" | "orange_money" | "bank_transfer";
  payout_account: string;
  created_at: string;
}

export interface PayoutRequest {
  id: string;
  ambassador_code: string;
  ambassador_name: string;
  phone: string;
  amount: number;
  method: string;
  wallet: string;
  status: "pending" | "processing" | "paid" | "declined";
  created_at: string;
  transaction_ref?: string | null;
}

export interface ReferredCandidateItem {
  id: string;
  nameMasked: string;
  offerTitle: string;
  company: string;
  language: string;
  status: string;
  stageLabel: string;
  appliedAt: string;
  bountyEgp: number;
  isEligible: boolean;
  bountyStatus: "pending_review" | "ready_to_pay" | "paid";
}

export interface AmbassadorDashboardData {
  ambassador: AmbassadorAccount;
  shareUrl: string;
  shareMessage: string;
  metrics: {
    totalReferred: number;
    inPipeline: number;
    placedCount: number;
    totalEarned: number;
    paidOut: number;
    availableBalance: number;
  };
  referrals: ReferredCandidateItem[];
  payouts: PayoutRequest[];
}

export function getBountyForOffer(offer?: { title?: string; language?: string | null } | null): number {
  if (!offer) return 1000;
  const lang = (offer.language || "").toLowerCase();
  const title = (offer.title || "").toLowerCase();
  if (lang.includes("german") || title.includes("german") || title.includes("ألماني")) return 3000;
  if (lang.includes("dutch") || title.includes("dutch") || title.includes("هولندي")) return 3500;
  if (lang.includes("french") || title.includes("french") || title.includes("فرنساوي")) return 2500;
  if (lang.includes("italian") || title.includes("italian") || title.includes("إيطالي")) return 2000;
  return 1000;
}

/**
 * Register or look up an Ambassador profile in Supabase
 */
export async function registerOrGetAmbassador({
  name,
  phone,
  email,
  payout_method = "instapay",
  payout_account,
}: {
  name: string;
  phone: string;
  email?: string;
  payout_method?: "vodafone_cash" | "instapay" | "orange_money" | "bank_transfer";
  payout_account?: string;
}): Promise<AmbassadorAccount> {
  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "register",
      name,
      phone,
      email,
      payout_method,
      payout_account,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.ambassador) {
    throw new Error(json.error || "Failed to register ambassador in database.");
  }
  return json.ambassador as AmbassadorAccount;
}

/**
 * Fetch full dashboard stats & referred applicants from Supabase
 */
export async function getAmbassadorDashboard(queryCodeOrPhone: string): Promise<AmbassadorDashboardData | null> {
  const rawQuery = (queryCodeOrPhone || "").trim();
  if (!rawQuery) return null;

  const res = await fetch(`/api/referrals?q=${encodeURIComponent(rawQuery)}`);
  if (res.status === 404) return null;
  const json = await res.json();
  if (!res.ok || !json.ambassador) {
    throw new Error(json.error || "Failed to load ambassador dashboard.");
  }

  const amb: AmbassadorAccount = json.ambassador;
  const shareUrl = buildCandidateShareUrl(amb.referral_code);
  const shareMessage = buildCandidateReferralShareMessage({
    referrerName: amb.name,
    code: amb.referral_code,
    shareUrl,
  });

  return {
    ambassador: amb,
    shareUrl,
    shareMessage,
    metrics: json.metrics,
    referrals: json.referrals || [],
    payouts: json.payouts || [],
  };
}

/**
 * Submit Payout Request to Supabase
 */
export async function submitPayoutRequest({
  refCode,
  amount,
  paymentMethod,
  walletNumber,
}: {
  refCode: string;
  amount: number;
  paymentMethod: string;
  walletNumber: string;
}): Promise<PayoutRequest> {
  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "request_payout",
      refCode,
      amount,
      paymentMethod,
      walletNumber,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.payout) {
    throw new Error(json.error || "Failed to submit payout request.");
  }
  return json.payout as PayoutRequest;
}

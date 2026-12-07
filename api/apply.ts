import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { evaluateCandidateWithModel } from "../src/lib/candidate-scoring";

export const config = {
  runtime: "nodejs",
};

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0020")) return "0" + digits.slice(4);
  if (digits.startsWith("20")) return "0" + digits.slice(2);
  if (digits.startsWith("01")) return digits;
  return digits;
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
  return `QH-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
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

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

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

    // 3. Consolidate initial transcripts
    const consolidatedTranscripts: Record<string, string> = { ...(data.transcripts || {}) };
    for (const vn of data.voice_notes || []) {
      if (vn.lang && vn.transcript) {
        consolidatedTranscripts[vn.lang] = vn.transcript;
      } else if (vn.lang && (vn.is_silent || vn.is_empty)) {
        consolidatedTranscripts[vn.lang] = "[No audio detected - silent/empty]";
      }
    }

    // 4. Real Multimodal Voice + Profile AI Evaluation
    const aiResult = await evaluateCandidateWithModel({
      applicant: {
        full_name: data.full_name,
        email: cleanEmail,
        phone: cleanPhone,
        age: data.age,
        location: data.location,
        grad_status: data.grad_status,
        english_level: data.english_level,
        experience_years: data.experience_years,
        salary_expectation: data.salary_expectation,
        answers: data.answers,
        cv_data: data.cv_data,
        cv_path: data.cv_path,
        voice_notes: data.voice_notes || [],
        transcripts: consolidatedTranscripts,
      },
      offer: offerRow,
    });

    const finalTranscripts = {
      ...consolidatedTranscripts,
      ...(aiResult.transcripts || {}),
    };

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

    // Strip heavy base64 audio from stored voice_notes when a real http URL exists to keep DB lean
    const storedVoiceNotes = (data.voice_notes ?? []).map((vn: any) => ({
      lang: vn.lang,
      path: vn.path,
      data: vn.path?.startsWith("http") ? undefined : vn.data,
      is_silent: vn.is_silent,
      is_empty: vn.is_empty,
      detected_language: vn.detected_language,
      has_arabic_words: vn.has_arabic_words,
      transcript: finalTranscripts[vn.lang] || vn.transcript || "",
      audio_level: vn.audio_level,
      duration_seconds: vn.duration_seconds,
    }));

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
      transcripts: finalTranscripts,
      english_score: aiResult.english_score,
      comm_score: aiResult.comm_score,
      exp_score: aiResult.exp_score,
      total_score: aiResult.total_score,
      ai_notes: aiResult.ai_notes,
      ai_reason: aiResult.ai_reason,
      status: "new",
      admin_notes: null,
      cv_review_notes: null,
      cv_review_status: null,
      scoring_status: aiResult.scoring_status === "done" ? "done" : "done",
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

    return res.status(200).json({
      ok: true,
      id: newId,
      referral_code: refCode,
      gate_pass_code: gatePassCode,
      scores: {
        english_score: aiResult.english_score,
        comm_score: aiResult.comm_score,
        exp_score: aiResult.exp_score,
        total_score: aiResult.total_score,
        ai_reason: aiResult.ai_reason,
      },
    });
  } catch (err: any) {
    console.error("[QuickHire Apply Exception]:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}

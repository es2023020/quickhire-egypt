import { requestApplicationScoring } from "./ai-scoring";
import { supabase } from "@/integrations/supabase/client";

// ─── Types ───────────────────────────────────────────────────────────────────

export type AdminApplicationRow = {
  dossier_access_code?: string | null;
  id: string;
  offer_id: string;
  wave_capacity?: number | null;
  full_name: string;
  email: string;
  phone: string;
  age: number | null;
  location: string | null;
  grad_status: string | null;
  english_level: string | null;
  experience_years: number | null;
  salary_expectation: string | null;
  cv_path: string | null;
  cv_data: string | null;
  voice_notes: { lang: string; path: string; data?: string }[];
  transcripts: Record<string, string>;
  english_score: number | null;
  comm_score: number | null;
  exp_score: number | null;
  total_score: number | null;
  ai_notes: string | null;
  status: string;
  admin_notes: string | null;
  cv_review_notes?: string | null;
  cv_review_status?: "pending" | "approved" | "rejected" | null;
  scoring_status: string;
  interview_date?: string | null;
  interview_time?: string | null;
  interview_site?: string | null;
  interview_address?: string | null;
  interview_maps_link?: string | null;
  interview_bus_point?: string | null;
  interview_bus_time?: string | null;
  interview_notes?: string | null;
  interview_attendance?: "pending" | "confirmed" | "attended" | "no_show" | "reschedule_requested" | null;
  wave_tag?: string | null;
  referred_by?: string | null;
  referral_code?: string | null;
  outcome_code?: string | null;
  outcome_notes?: string | null;
  pipeline_stage?: string | null;
  pipeline_history?: Array<{
    stage: string;
    changed_by: string;
    role: "admin" | "client_hr";
    comment: string | null;
    timestamp: string;
  }> | null;
  placement_fee?: number | null;
  billing_status?: "pending_guarantee" | "invoiced" | "collected" | null;
  bounty_status?: "pending_review" | "ready_to_pay" | "paid" | null;
  bounty_payment_method?: "vodafone_cash" | "instapay" | "orange_money" | "bank_transfer" | null;
  bounty_transaction_ref?: string | null;
  bounty_paid_at?: string | null;
  created_at: string;
  updated_at: string;
  offer: { title: string; slug: string; company: string } | null;
};

export type AdminApplicationDetail = AdminApplicationRow & {
  answers: Record<string, string | number | boolean | null>;
  offer:
    | (AdminApplicationRow["offer"] & {
        id: string;
        category: string;
        language: string | null;
        salary_text: string;
        location: string;
        requirements: string[];
        benefits: string[];
        hr_phone: string | null;
        form_schema: { voice_notes?: { lang: string; prompt: string }[] };
      })
    | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Normalise Egyptian phone numbers: 01xxxxxxxx → +201xxxxxxxx */
function toLatinDigits(value: string): string {
  // Egyptian keyboards type ٠١٢٣٤٥٦٧٨٩ as often as 0123456789. A number is a
  // number, so the two are folded together before anything is parsed.
  return (value || "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizePhone(phone: string): string {
  if (!phone) return phone;
  const digits = toLatinDigits(phone).replace(/[^0-9+]/g, "");
  if (digits.startsWith("+2")) return digits;
  if (digits.startsWith("2") && digits.length === 12) return "+" + digits;
  if (digits.startsWith("0")) return "+2" + digits;
  return phone;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToAdminRow(row: Record<string, any>): AdminApplicationRow {
  const offerRaw = row.offer;
  const offer = offerRaw
    ? { title: offerRaw.title, slug: offerRaw.slug, company: offerRaw.company }
    : null;

  return {
    id: row.id,
    dossier_access_code: row.dossier_access_code ?? null,
    offer_id: row.offer_id,
    full_name: row.full_name,
    email: row.email,
    phone: normalizePhone(row.phone || ""),
    age: row.age ?? null,
    location: row.location ?? null,
    grad_status: row.grad_status ?? null,
    english_level: row.english_level ?? null,
    experience_years: row.experience_years ?? null,
    salary_expectation: row.salary_expectation ?? null,
    cv_path: row.cv_path ?? null,
    cv_data: row.cv_data ?? null,
    voice_notes: Array.isArray(row.voice_notes) ? row.voice_notes : [],
    transcripts: (row.transcripts as Record<string, string>) ?? {},
    english_score: row.english_score ?? null,
    comm_score: row.comm_score ?? null,
    exp_score: row.exp_score ?? null,
    total_score: row.total_score ?? null,
    ai_notes: row.ai_notes ?? null,
    status: row.status ?? "new",
    admin_notes: row.admin_notes ?? null,
    cv_review_notes: row.cv_review_notes ?? null,
    cv_review_status: row.cv_review_status ?? null,
    scoring_status: row.scoring_status ?? "pending",
    interview_date: row.interview_date ?? null,
    interview_time: row.interview_time ?? null,
    interview_site: row.interview_site ?? null,
    interview_address: row.interview_address ?? null,
    interview_maps_link: row.interview_maps_link ?? null,
    interview_bus_point: row.interview_bus_point ?? null,
    interview_bus_time: row.interview_bus_time ?? null,
    interview_notes: row.interview_notes ?? null,
    interview_attendance: row.interview_attendance ?? null,
    wave_tag: row.wave_tag ?? null,
    wave_capacity: row.wave_capacity ?? null,
    referred_by: row.referred_by ?? null,
    referral_code: row.referral_code ?? null,
    outcome_code: row.outcome_code ?? null,
    outcome_notes: row.outcome_notes ?? null,
    pipeline_stage: row.pipeline_stage ?? null,
    pipeline_history: Array.isArray(row.pipeline_history) ? row.pipeline_history : null,
    placement_fee: row.placement_fee ?? null,
    billing_status: row.billing_status ?? null,
    bounty_status: row.bounty_status ?? null,
    bounty_payment_method: row.bounty_payment_method ?? null,
    bounty_transaction_ref: row.bounty_transaction_ref ?? null,
    bounty_paid_at: row.bounty_paid_at ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at ?? row.created_at,
    offer,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToAdminDetail(row: Record<string, any>): AdminApplicationDetail {
  const base = rowToAdminRow(row);
  const offerRaw = row.offer;

  const offer: AdminApplicationDetail["offer"] = offerRaw
    ? {
        id: offerRaw.id,
        title: offerRaw.title,
        slug: offerRaw.slug,
        company: offerRaw.company,
        category: offerRaw.category ?? "Sales Representative",
        language: offerRaw.language ?? null,
        salary_text: offerRaw.salary_text ?? "TBC",
        location: offerRaw.location ?? "Cairo",
        requirements: Array.isArray(offerRaw.requirements) ? offerRaw.requirements : [],
        benefits: Array.isArray(offerRaw.benefits) ? offerRaw.benefits : [],
        hr_phone: offerRaw.hr_phone ?? null,
        form_schema: (offerRaw.form_schema as { voice_notes?: { lang: string; prompt: string }[] }) ?? {},
      }
    : null;

  return {
    ...base,
    answers: (row.answers as Record<string, string | number | boolean | null>) ?? {},
    offer,
  };
}

const APP_SELECT_ROW = `
  *,
  offer:offers(
    id, title, slug, company, category, language,
    salary_text, location, requirements, benefits,
    hr_phone, form_schema
  )
`.trim();

// ─── Duplicate application check ─────────────────────────────────────────────

export async function checkApplicationExists({
  offer_id,
  email,
  phone,
}: {
  offer_id: string;
  email: string;
  phone: string;
}): Promise<{ exists: boolean; existingApp?: AdminApplicationRow }> {
  if (!offer_id) return { exists: false };
  const cleanEmail = (email || "").trim().toLowerCase();
  const normalizedPhone = normalizePhone(phone || "");

  try {
    const { data, error } = await supabase
      .from("applications")
      .select(APP_SELECT_ROW)
      .eq("offer_id", offer_id);

    if (error || !data) return { exists: false };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const matched = data.find((row: any) => {
      const rowEmail = (row.email || "").trim().toLowerCase();
      const rowPhone = normalizePhone(row.phone || "");
      const emailMatch = Boolean(cleanEmail && rowEmail && rowEmail === cleanEmail);
      const phoneMatch = Boolean(normalizedPhone && rowPhone && rowPhone === normalizedPhone);
      return emailMatch || phoneMatch;
    });

    if (matched) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return { exists: true, existingApp: rowToAdminRow(matched as any) };
    }
  } catch (err) {
    console.warn("[QuickHire] Error checking existing application:", err);
  }

  return { exists: false };
}

// ─── Submit application ───────────────────────────────────────────────────────

export async function submitApplication({ data }: {
  data: {
    offer_id: string;
    full_name: string;
    email: string;
    phone: string;
    age?: number | null;
    location?: string | null;
    grad_status?: string | null;
    english_level?: string | null;
    experience_years?: number | null;
    salary_expectation?: string | null;
    answers: Record<string, unknown>;
    cv_path?: string | null;
    cv_data?: string | null;
    voice_ai_consent?: "ember-vertex-audio-v1";
    voice_notes: Array<{
      lang: string;
      path: string;
      uploadReceipt?: string;
      data?: string;
      is_silent?: boolean;
      is_empty?: boolean;
      detected_language?: string;
      has_arabic_words?: boolean;
      transcript?: string;
      audio_level?: number;
      duration_seconds?: number;
    }>;
    transcripts?: Record<string, string>;
    referred_by?: string | null;
    newsletter_opt_in?: boolean;
  };
}): Promise<{ id: string; referral_code: string }> {
  let res: Response;
  try {
    res = await fetch("/api/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      // A submit that never settles leaves the candidate with a dead button.
      signal: AbortSignal.timeout(180000),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new Error(
      timedOut
        ? "The submission took too long and was stopped. Your details are still on this page; press submit again."
        : "We could not reach the server. Check your connection and press submit again."
    );
  }
  const result = await res.json().catch(() => ({}));
  if (!res.ok || !result.id || !result.referral_code) {
    throw new Error(result.error || "We could not submit your application. Please try again.");
  }
  return { id: result.id, referral_code: result.referral_code };
}

// ─── Admin: list applications ─────────────────────────────────────────────────

export async function adminListApplications({ data }: {
  data: { offer_id?: string | null; status?: string | null };
}): Promise<AdminApplicationRow[]> {
  let query = supabase
    .from("applications")
    .select(APP_SELECT_ROW)
    .order("created_at", { ascending: false });

  if (data.offer_id) query = query.eq("offer_id", data.offer_id);
  if (data.status) query = query.eq("status", data.status);

  const { data: rows, error } = await query;
  if (error) {
    console.warn("[QuickHire] adminListApplications error:", error.message);
    return [];
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (rows ?? []).map((r: any) => rowToAdminRow(r));
}

// ─── Admin: get single application ───────────────────────────────────────────

export async function adminGetApplication({ data }: { data: { id: string } }): Promise<AdminApplicationDetail | null> {
  const { data: row, error } = await supabase
    .from("applications")
    .select(APP_SELECT_ROW)
    .eq("id", data.id)
    .maybeSingle();

  if (error || !row) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return rowToAdminDetail(row as any);
}

// ─── Admin: update status / notes / scores ────────────────────────────────────

export async function adminUpdateApplicationStatus({ data }: {
  data: {
    id: string;
    status?: "new" | "shortlisted" | "rejected" | "hired";
    admin_notes?: string;
    english_score?: number;
    comm_score?: number;
    exp_score?: number;
    cv_review_notes?: string | null;
    cv_review_status?: "pending" | "approved" | "rejected" | null;
    transcripts?: Record<string, string> | null;
  };
}): Promise<{ ok: boolean }> {
  // Fetch current scores to compute total
  const { data: cur } = await supabase
    .from("applications")
    .select("english_score, comm_score, exp_score")
    .eq("id", data.id)
    .maybeSingle();

  const eng = data.english_score ?? cur?.english_score ?? 0;
  const comm = data.comm_score ?? cur?.comm_score ?? 0;
  const exp = data.exp_score ?? cur?.exp_score ?? 0;
  const scoreChanged = data.english_score !== undefined || data.comm_score !== undefined || data.exp_score !== undefined;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = { updated_at: new Date().toISOString() };
  if (data.status !== undefined) patch.status = data.status;
  if (data.admin_notes !== undefined) patch.admin_notes = data.admin_notes;
  if (data.english_score !== undefined) patch.english_score = data.english_score;
  if (data.comm_score !== undefined) patch.comm_score = data.comm_score;
  if (data.exp_score !== undefined) patch.exp_score = data.exp_score;
  if (data.cv_review_notes !== undefined) patch.cv_review_notes = data.cv_review_notes;
  if (data.cv_review_status !== undefined) patch.cv_review_status = data.cv_review_status;
  if (data.transcripts !== undefined) patch.transcripts = data.transcripts ?? {};
  if (scoreChanged) {
    patch.total_score = eng + comm + exp;
    patch.scoring_status = "done";
  }

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);
  if (error) {
    console.warn("[QuickHire] adminUpdateApplicationStatus error:", error.message);
    return { ok: false };
  }
  return { ok: true };
}

// ─── Admin: update applicant profile ─────────────────────────────────────────

export async function adminUpdateApplicant({ data }: {
  data: {
    id: string;
    full_name?: string;
    email?: string;
    phone?: string;
    age?: number | null;
    location?: string | null;
    grad_status?: string | null;
    english_level?: string | null;
    experience_years?: number | null;
    salary_expectation?: string | null;
    cv_path?: string | null;
    cv_data?: string | null;
  };
}): Promise<{ ok: boolean }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = { updated_at: new Date().toISOString() };
  if (data.full_name !== undefined) patch.full_name = data.full_name;
  if (data.email !== undefined) patch.email = data.email;
  if (data.phone !== undefined) patch.phone = normalizePhone(data.phone);
  if (data.age !== undefined) patch.age = data.age;
  if (data.location !== undefined) patch.location = data.location;
  if (data.grad_status !== undefined) patch.grad_status = data.grad_status;
  if (data.english_level !== undefined) patch.english_level = data.english_level;
  if (data.experience_years !== undefined) patch.experience_years = data.experience_years;
  if (data.salary_expectation !== undefined) patch.salary_expectation = data.salary_expectation;
  if (data.cv_path !== undefined) patch.cv_path = data.cv_path;
  if (data.cv_data !== undefined) patch.cv_data = data.cv_data;

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);
  if (error) {
    console.warn("[QuickHire] adminUpdateApplicant error:", error.message);
    return { ok: false };
  }
  return { ok: true };
}

// ─── Admin: schedule interview ────────────────────────────────────────────────

// "11:30 AM" is what the team writes and what every email, WhatsApp message and
// candidate page already reads back, so the stored value stays in that shape.
// It only has to be a real time: the sort, the calendar link and the "already
// passed today" check all depend on being able to read it.
export function normalizeInterviewTime(raw: string): string | null {
  const m = (raw || "").trim().match(/^(\d{1,2})[:.](\d{2})\s*([ap]m)?$/i);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = Number(m[2]);
  const suffix = m[3]?.toLowerCase();
  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes > 59) return null;
  if (suffix) {
    if (hours < 1 || hours > 12) return null;
    if (suffix === "pm" && hours < 12) hours += 12;
    if (suffix === "am" && hours === 12) hours = 0;
  } else if (hours > 23) {
    return null;
  }
  const suffixOut = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffixOut}`;
}

function localDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// The pipeline stage is what the employer reads. Booking a slot moves the
// candidate to "interview_scheduled"; cancelling that slot has to put the stage
// back with it, or the client keeps seeing an interview that no longer exists.
// The stage to go back to is the one the candidate reached before the booking,
// read from their own history: "shortlisted" is a status, not a pipeline stage.
function previousPipelineStage(history: unknown, fallback = "applied"): string {
  const list = Array.isArray(history) ? history : [];
  for (let i = list.length - 1; i >= 0; i--) {
    const stage = String((list[i] as { stage?: string } | null)?.stage || "");
    if (stage && stage !== "interview_scheduled") return stage;
  }
  return fallback;
}

function appendStageHistory(history: unknown, stage: string, comment: string) {
  const list = Array.isArray(history) ? [...history] : [];
  list.push({
    stage,
    changed_by: "QuickHire Admin",
    role: "admin" as const,
    comment,
    timestamp: new Date().toISOString(),
  });
  return list;
}

export async function adminScheduleInterview({ data }: {
  data: {
    id: string;
    interview_date: string;
    interview_time: string;
    interview_site: string;
    interview_address?: string | null;
    interview_maps_link?: string | null;
    interview_bus_point?: string | null;
    interview_bus_time?: string | null;
    interview_notes?: string | null;
    wave_tag?: string | null;
    wave_capacity?: number | null;
    interview_attendance?: "pending" | "confirmed" | "attended" | "no_show";
    status?: "shortlisted" | "new" | "hired" | "rejected";
  };
}): Promise<{ ok: boolean; waveTag: string | null; capacitySaved: boolean }> {
  const date = (data.interview_date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) {
    throw new Error("Pick the interview date.");
  }
  const today = localDateString(new Date());
  if (date < today) {
    throw new Error("That date has already passed. Pick today or a later day.");
  }
  const time = normalizeInterviewTime(data.interview_time);
  if (!time) {
    throw new Error("Write the time like 11:30 AM.");
  }
  if (date === today) {
    const now = new Date();
    const [hh, mm] = time.replace(/\s?(AM|PM)/i, "").split(":").map(Number);
    const isPm = /PM/i.test(time);
    const minutes = ((isPm ? (hh % 12) + 12 : hh % 12) * 60) + mm;
    if (minutes <= now.getHours() * 60 + now.getMinutes()) {
      throw new Error("That time has already passed today. Pick a later time.");
    }
  }
  const site = (data.interview_site || "").trim();
  if (!site) {
    throw new Error("Pick the hub the interview happens at.");
  }

  // Fetch the current row: the status a candidate already reached is not this
  // form's to overwrite. Booking a slot for someone already hired or rejected
  // must not quietly move them back into the shortlist.
  const { data: cur, error: readError } = await supabase
    .from("applications")
    .select("status,pipeline_stage,interview_attendance")
    .eq("id", data.id)
    .maybeSingle();
  if (readError || !cur) {
    throw new Error("That application could not be found.");
  }
  const currentStatus = String((cur as { status?: string }).status || "");
  const currentStage = String((cur as { pipeline_stage?: string }).pipeline_stage || "applied");
  const statusLocked = currentStatus === "hired" || currentStatus === "rejected";
  const newStatus = statusLocked
    ? currentStatus
    : currentStatus === "new" || !currentStatus
      ? "shortlisted"
      : currentStatus;
  // The employer's pipeline reads the stage, not the status. A booked interview
  // that leaves the stage on "applied" tells the client nothing happened, so a
  // candidate still at an earlier stage moves to interview_scheduled. A stage
  // further along (offer, accepted, rejected) is left where the client put it.
  const EARLIER_STAGES = ["applied", "new", "screening", "shortlisted", "scored", ""];
  const newStage = EARLIER_STAGES.includes(currentStage) ? "interview_scheduled" : currentStage;

  const waveTag = (data.wave_tag || "").trim() || null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = {
    interview_date: date,
    interview_time: time,
    interview_site: site,
    interview_address: data.interview_address ?? null,
    interview_maps_link: data.interview_maps_link ?? null,
    interview_bus_point: data.interview_bus_point ?? null,
    interview_bus_time: data.interview_bus_time ?? null,
    interview_notes: data.interview_notes ?? null,
    wave_tag: waveTag,
    status: newStatus,
    pipeline_stage: newStage,
    updated_at: new Date().toISOString(),
  };
  // Moving a slot must not erase that the candidate already confirmed or
  // already attended: only an explicit attendance change writes this field.
  // The one exception is a reschedule request: this booking is the answer to
  // it, so the row stops asking the team to act on it.
  if (data.interview_attendance) {
    patch.interview_attendance = data.interview_attendance;
  } else if (String((cur as { interview_attendance?: string }).interview_attendance || "") === "reschedule_requested") {
    patch.interview_attendance = "pending";
  }

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);
  if (error) {
    console.warn("[QuickHire] adminScheduleInterview error:", error.message);
    throw new Error("The interview could not be saved. Try again.");
  }

  // Capacity belongs to the wave, not to one candidate, so every row in the
  // wave carries it. It is written separately and its failure is not fatal:
  // a missing column must never stop an interview being booked.
  let capacitySaved = true;
  if (waveTag && data.wave_capacity != null && Number.isFinite(data.wave_capacity)) {
    const { error: capacityError } = await supabase
      .from("applications")
      .update({ wave_capacity: Math.max(1, Math.round(data.wave_capacity)) })
      .eq("wave_tag", waveTag);
    if (capacityError) {
      capacitySaved = false;
      console.warn("[QuickHire] wave capacity not saved:", capacityError.message);
    }
  }

  return { ok: true, waveTag, capacitySaved };
}

// ─── Admin: clear one interview slot ──────────────────────────────────────────

export async function adminClearInterview({ data }: { data: { id: string } }): Promise<{ ok: boolean }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = {
    interview_date: null,
    interview_time: null,
    interview_site: null,
    interview_address: null,
    interview_maps_link: null,
    interview_bus_point: null,
    interview_bus_time: null,
    interview_notes: null,
    interview_attendance: "pending",
    wave_tag: null,
    updated_at: new Date().toISOString(),
  };

  // Read the stage first: a cancelled interview must not leave the candidate
  // sitting on "Interview scheduled" in the employer's pipeline.
  const { data: cur } = await supabase
    .from("applications")
    .select("pipeline_stage,pipeline_history")
    .eq("id", data.id)
    .maybeSingle();
  const current = cur as { pipeline_stage?: string | null; pipeline_history?: unknown } | null;
  if (String(current?.pipeline_stage || "") === "interview_scheduled") {
    const back = previousPipelineStage(current?.pipeline_history);
    patch.pipeline_stage = back;
    patch.pipeline_history = appendStageHistory(
      current?.pipeline_history,
      back,
      "Interview cancelled - stage restored",
    );
  }

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);

  if (error) {
    console.warn("[QuickHire] adminClearInterview error:", error.message);
    throw new Error("That slot could not be removed. Try again.");
  }
  return { ok: true };
}

// ─── Admin: delete a whole wave ───────────────────────────────────────────────

export async function adminClearWave({ data }: { data: { waveTag: string } }): Promise<{ count: number }> {
  const tag = (data.waveTag || "").trim();
  if (!tag) throw new Error("Which wave?");
  const { data: rows, error: listError } = await supabase
    .from("applications")
    .select("id,pipeline_stage,pipeline_history")
    .eq("wave_tag", tag);
  if (listError) throw new Error("That wave could not be read. Try again.");
  const list = (rows ?? []) as Array<{
    id: string;
    pipeline_stage?: string | null;
    pipeline_history?: unknown;
  }>;
  const ids = list.map((r) => r.id);
  if (!ids.length) return { count: 0 };

  const { error } = await supabase
    .from("applications")
    .update({
      interview_date: null,
      interview_time: null,
      interview_site: null,
      interview_address: null,
      interview_maps_link: null,
      interview_bus_point: null,
      interview_bus_time: null,
      interview_notes: null,
      interview_attendance: "pending",
      wave_tag: null,
      updated_at: new Date().toISOString(),
    })
    .in("id", ids);

  if (error) {
    console.warn("[QuickHire] adminClearWave error:", error.message);
    throw new Error("That wave could not be deleted. Try again.");
  }

  // Each candidate the booking moved to "Interview scheduled" goes back to the
  // shortlist with it, so the employer's pipeline matches the empty slot.
  for (const row of list) {
    if (String(row.pipeline_stage || "") !== "interview_scheduled") continue;
    const back = previousPipelineStage(row.pipeline_history);
    const { error: stageError } = await supabase
      .from("applications")
      .update({
        pipeline_stage: back,
        pipeline_history: appendStageHistory(
          row.pipeline_history,
          back,
          "Wave deleted - stage restored",
        ),
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    if (stageError) {
      console.warn("[QuickHire] adminClearWave stage reset:", stageError.message);
    }
  }

  return { count: ids.length };
}

// ─── Admin: set a wave's capacity ─────────────────────────────────────────────

export async function adminSetWaveCapacity({ data }: { data: { waveTag: string; capacity: number | null } }): Promise<{ ok: boolean }> {
  const tag = (data.waveTag || "").trim();
  if (!tag) throw new Error("A wave needs a tag before it can carry a capacity.");
  const capacity = data.capacity == null ? null : Math.max(1, Math.round(data.capacity));
  const { error } = await supabase
    .from("applications")
    .update({ wave_capacity: capacity, updated_at: new Date().toISOString() })
    .eq("wave_tag", tag);
  if (error) {
    console.warn("[QuickHire] adminSetWaveCapacity error:", error.message);
    throw new Error("The capacity could not be saved. It needs the wave_capacity migration first.");
  }
  return { ok: true };
}

// ─── Admin: update interview attendance ───────────────────────────────────────

export async function adminUpdateInterviewAttendance({ data }: {
  data: {
    id: string;
    attendance: "pending" | "confirmed" | "attended" | "no_show";
  };
}): Promise<{ ok: boolean }> {
  const { error } = await supabase.from("applications").update({
    interview_attendance: data.attendance,
    updated_at: new Date().toISOString(),
  }).eq("id", data.id);

  if (error) {
    console.warn("[QuickHire] adminUpdateInterviewAttendance error:", error.message);
    throw new Error("The attendance was not saved. Try again.");
  }
  return { ok: true };
}

// ─── Admin: update outcome ────────────────────────────────────────────────────

export async function adminUpdateOutcome({ data }: {
  data: {
    id: string;
    outcome_code: string;
    outcome_notes?: string | null;
    status?: "hired" | "shortlisted" | "rejected";
  };
}): Promise<{ ok: boolean }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = {
    outcome_code: data.outcome_code,
    updated_at: new Date().toISOString(),
  };
  if (data.outcome_notes !== undefined) patch.outcome_notes = data.outcome_notes;
  if (data.status) patch.status = data.status;

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);
  if (error) {
    console.warn("[QuickHire] adminUpdateOutcome error:", error.message);
    return { ok: false };
  }
  return { ok: true };
}

// ─── Admin: reroute applicant to a different offer ────────────────────────────

export async function adminRerouteApplicant({ data }: {
  data: {
    id: string;
    new_offer_id: string;
    reason?: string;
  };
}): Promise<{ ok: boolean }> {
  // Fetch current app + old offer title
  const { data: app } = await supabase
    .from("applications")
    .select("offer_id, admin_notes")
    .eq("id", data.id)
    .maybeSingle();

  let oldTitle = app?.offer_id ?? "unknown";
  let newTitle = data.new_offer_id;
  try {
    const [oldRes, newRes] = await Promise.all([
      supabase.from("offers").select("title").eq("id", app?.offer_id ?? "").maybeSingle(),
      supabase.from("offers").select("title").eq("id", data.new_offer_id).maybeSingle(),
    ]);
    if (oldRes.data?.title) oldTitle = oldRes.data.title;
    if (newRes.data?.title) newTitle = newRes.data.title;
  } catch (_) {
    // non-fatal
  }

  const dateStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  const note = `[Auto-Pooled & Fast-Tracked ${dateStr}] Re-routed from "${oldTitle}" to "${newTitle}"${data.reason ? ` (${data.reason})` : ""}`;
  const existingNotes = app?.admin_notes ?? "";
  const newNotes = existingNotes ? `${existingNotes}\n${note}` : note;

  const { error } = await supabase.from("applications").update({
    offer_id: data.new_offer_id,
    status: "shortlisted",
    admin_notes: newNotes,
    updated_at: new Date().toISOString(),
  }).eq("id", data.id);

  if (error) {
    console.warn("[QuickHire] adminRerouteApplicant error:", error.message);
    return { ok: false };
  }
  return { ok: true };
}

// ─── Admin: delete application ────────────────────────────────────────────────

// Deleting the row alone leaves the CV and the voice note in storage, where the
// CV is still reachable by its public URL. The server route removes both objects
// first, then the row, using the service role.
async function deleteApplicationsWithAssets(ids: string[]): Promise<{ ok: boolean; count: number }> {
  if (!ids.length) return { ok: true, count: 0 };

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) {
    throw new Error("Your admin session expired. Sign in again and retry the delete.");
  }

  const res = await fetch("/api/admin-applications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: "delete_applications", ids }),
  }).catch((err) => {
    throw new Error(err instanceof Error ? err.message : "Could not reach the server. Check your connection and retry.");
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    // An expired admin session is normal, so name it instead of a generic failure.
    if (res.status === 401) {
      throw new Error("Your admin session expired. Sign in again and retry the delete.");
    }
    if (res.status === 403) {
      throw new Error("Only a QuickHire admin can delete candidate records.");
    }
    throw new Error(json?.error || "Could not delete this applicant. Nothing was removed.");
  }
  return { ok: true, count: json.count ?? ids.length };
}

export async function adminDeleteApplication({ data }: { data: { id: string } }): Promise<{ ok: boolean }> {
  const { ok } = await deleteApplicationsWithAssets([data.id]);
  return { ok };
}

// ─── Admin: signed URL (stub — no Supabase Storage configured) ───────────────

export async function adminGetSignedUrl(_args: {
  data: { bucket: string; path: string };
}): Promise<{ url: string }> {
  return { url: "" };
}

// ─── Admin: AI re-score ───────────────────────────────────────────────────────

export async function adminRescore({ data }: { data: { id: string } }): Promise<{
  ok: boolean;
  status: string;
  message: string;
}> {
  try {
    const result = await requestApplicationScoring(data.id);
    return { ok: result.ok, status: result.status, message: result.message };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Scoring failed.";
    return { ok: false, status: "error", message };
  }
}

// ─── Admin: stats ─────────────────────────────────────────────────────────────

export async function adminStats(): Promise<{
  total: number;
  today: number;
  shortlisted: number;
  activeOffers: number;
}> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

  const [totalRes, todayRes, shortlistRes, offersRes] = await Promise.all([
    supabase.from("applications").select("*", { count: "exact", head: true }),
    supabase.from("applications").select("*", { count: "exact", head: true }).gte("created_at", since),
    supabase.from("applications").select("*", { count: "exact", head: true }).eq("status", "shortlisted"),
    supabase.from("offers").select("*", { count: "exact", head: true }).eq("status", "active"),
  ]);

  return {
    total: totalRes.count ?? 0,
    today: todayRes.count ?? 0,
    shortlisted: shortlistRes.count ?? 0,
    activeOffers: offersRes.count ?? 0,
  };
}

// ─── Admin: bulk operations ───────────────────────────────────────────────────

export async function adminBulkUpdateStatus({ data }: {
  data: {
    ids: string[];
    status: "new" | "shortlisted" | "hired" | "rejected";
  };
}): Promise<{ count: number }> {
  if (!data.ids.length) return { count: 0 };

  const { error, count } = await supabase
    .from("applications")
    .update({ status: data.status, updated_at: new Date().toISOString() })
    .in("id", data.ids);

  if (error) {
    console.warn("[QuickHire] adminBulkUpdateStatus error:", error.message);
    return { count: 0 };
  }
  return { count: count ?? data.ids.length };
}

export async function adminBulkAssignWave({ data }: {
  data: {
    ids: string[];
    wave_tag: string;
  };
}): Promise<{ count: number }> {
  if (!data.ids.length) return { count: 0 };

  const { error, count } = await supabase
    .from("applications")
    .update({ wave_tag: data.wave_tag.trim() || null, updated_at: new Date().toISOString() })
    .in("id", data.ids);

  if (error) {
    console.warn("[QuickHire] adminBulkAssignWave error:", error.message);
    return { count: 0 };
  }
  return { count: count ?? data.ids.length };
}

export async function adminBulkDeleteApplications({ data }: {
  data: {
    ids: string[];
  };
}): Promise<{ count: number }> {
  if (!data.ids.length) return { count: 0 };

  const { ok, count } = await deleteApplicationsWithAssets(data.ids);
  return { count: ok ? count : 0 };
}

// ─── Tracking ─────────────────────────────────────────────────────────────────

export type TrackedApplication = {
  gate_pass_code?: string | null;
  id: string;
  full_name: string;
  email: string;
  phone: string;
  status: string;
  created_at: string;
  english_level: string | null;
  interview_date?: string | null;
  interview_time?: string | null;
  interview_site?: string | null;
  interview_address?: string | null;
  interview_maps_link?: string | null;
  interview_bus_point?: string | null;
  interview_bus_time?: string | null;
  interview_attendance?: "pending" | "confirmed" | "attended" | "no_show" | "reschedule_requested" | null;
  interview_notes?: string | null;
  referral_code?: string | null;
  referred_by?: string | null;
  // True when the interview address and gate pass were withheld because the
  // lookup was a bare phone number with no reference.
  locked?: boolean;
  pipeline_stage?: string | null;
  pipeline_history?: Array<{
    stage: string;
    changed_by: string;
    role: "admin" | "client_hr";
    comment: string | null;
    timestamp: string;
  }> | null;
  offer: {
    id: string;
    title: string;
    slug: string;
    company: string;
    location: string;
    salary_text: string;
    category: string;
  } | null;
};

export async function trackApplicationByPhone({ data }: {
  data: {
    query: string;
    code?: string;
  };
}): Promise<{ applications: TrackedApplication[]; requiresCode: boolean }> {
  const code = (data.code || "").trim();
  const url = `/api/track?q=${encodeURIComponent(data.query.trim())}${code ? `&code=${encodeURIComponent(code)}` : ""}`;
  const res = await fetch(url, { cache: "no-store" });
  const result = await res.json().catch(() => ({}));
  if (!res.ok || !Array.isArray(result.applications)) {
    throw new Error(result.error || "Tracking is temporarily unavailable. Please try again.");
  }
  return { applications: result.applications, requiresCode: Boolean(result.requires_code) };
}

// ─── Wave roster ──────────────────────────────────────────────────────────────

export type WaveRosterApplicant = AdminApplicationRow & {
  answers?: Record<string, string | number | boolean | null>;
};

export type WaveRosterResponse = {
  waveTag: string;
  totalCandidates: number;
  confirmedCount: number;
  attendedCount: number;
  passedCount: number;
  noShowCount: number;
  siteName: string | null;
  siteAddress: string | null;
  mapsLink: string | null;
  companyName: string | null;
  interviewDate: string | null;
  candidates: WaveRosterApplicant[];
  allAvailableWaves: string[];
};

export async function getWaveRoster({ data }: { data: { waveTag: string } }): Promise<WaveRosterResponse> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Sign in as a QuickHire admin to view this roster.");
  const res = await fetch(`/api/wave?tag=${encodeURIComponent(data.waveTag.trim())}`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    cache: "no-store",
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok || !result.ok || !Array.isArray(result.candidates)) {
    throw new Error(result.error || "Wave roster temporarily unavailable.");
  }
  return result;
}

// ─── Client: update wave status ───────────────────────────────────────────────

export async function clientUpdateCandidateWaveStatus({
  data,
}: {
  data: {
    id: string;
    attendance?: "pending" | "confirmed" | "attended" | "no_show";
    outcome_code?: string | null;
    status?: string;
    outcome_notes?: string | null;
    code?: string | null;
  };
}): Promise<{ ok: boolean; applicant?: WaveRosterApplicant }> {
  // Try serverless API first (securely bypasses client-side RLS)
  if (typeof window !== "undefined") {
    try {
      const codeFromUrl = new URLSearchParams(window.location.search).get("code") || data.code || "";
      const { data: { session } } = await supabase.auth.getSession();
      const apiEndpoint = codeFromUrl ? "/api/candidate" : "/api/wave";
      const res = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({
          id: data.id,
          code: codeFromUrl,
          attendance: data.attendance,
          outcome_code: data.outcome_code,
          status: data.status,
          outcome_notes: data.outcome_notes,
        }),
      });
      if (res.ok) {
        return { ok: true };
      }
    } catch (apiErr) {
      console.warn("[QuickHire] /api/candidate update fallback to direct supabase:", apiErr);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = { updated_at: new Date().toISOString() };

  if (data.attendance !== undefined) patch.interview_attendance = data.attendance;
  if (data.outcome_code !== undefined) {
    patch.outcome_code = data.outcome_code;
    if (data.outcome_code === "passed_offer") patch.status = "hired";
    else if (data.outcome_code === "passed_backup") patch.status = "shortlisted";
    else if (
      data.outcome_code?.startsWith("failed_") ||
      data.outcome_code?.startsWith("declined_") ||
      data.outcome_code === "no_show"
    ) {
      patch.status = "rejected";
    }
  }
  if (data.status !== undefined) patch.status = data.status;
  if (data.outcome_notes !== undefined) patch.outcome_notes = data.outcome_notes;

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);
  if (error) {
    console.warn("Direct update error:", error.message);
  }

  const { data: updated } = await supabase
    .from("applications")
    .select(APP_SELECT_ROW)
    .eq("id", data.id)
    .maybeSingle();

  return {
    ok: true,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    applicant: updated ? { ...rowToAdminRow(updated as any), answers: {} } : undefined,
  };
}

// ─── Admin: bounty payment ────────────────────────────────────────────────────

export async function adminUpdateBountyPayment({
  data,
}: {
  data: {
    id: string;
    bounty_status: "pending_review" | "ready_to_pay" | "paid";
    payment_method?: "vodafone_cash" | "instapay" | "orange_money" | "bank_transfer" | null;
    transaction_ref?: string | null;
  };
}): Promise<{ ok: boolean }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch: Record<string, any> = {
    bounty_status: data.bounty_status,
    updated_at: new Date().toISOString(),
  };
  if (data.payment_method !== undefined) patch.bounty_payment_method = data.payment_method;
  if (data.transaction_ref !== undefined) patch.bounty_transaction_ref = data.transaction_ref;
  if (data.bounty_status === "paid") patch.bounty_paid_at = new Date().toISOString();

  const { error } = await supabase.from("applications").update(patch).eq("id", data.id);
  if (error) throw new Error(`adminUpdateBountyPayment: ${error.message}`);
  return { ok: true };
}

// ─── Admin: billing status ────────────────────────────────────────────────────

export async function adminUpdateBillingStatus({
  data,
}: {
  data: {
    id: string;
    billing_status: "pending_guarantee" | "invoiced" | "collected";
  };
}): Promise<{ ok: boolean }> {
  const { error } = await supabase.from("applications").update({
    billing_status: data.billing_status,
    updated_at: new Date().toISOString(),
  }).eq("id", data.id);
  if (error) throw new Error(`adminUpdateBillingStatus: ${error.message}`);
  return { ok: true };
}

// ─── Admin: pipeline stage ────────────────────────────────────────────────────

export async function adminUpdatePipelineStage({
  data,
}: {
  data: {
    id: string;
    stage: string;
    changed_by: string;
    role: "admin" | "client_hr";
    comment?: string | null;
  };
}): Promise<{ ok: boolean }> {
  const { data: cur } = await supabase
    .from("applications")
    .select("pipeline_history")
    .eq("id", data.id)
    .maybeSingle();

  const history: AdminApplicationRow["pipeline_history"] = Array.isArray(cur?.pipeline_history)
    ? cur.pipeline_history
    : [];

  history.push({
    stage: data.stage,
    changed_by: data.changed_by,
    role: data.role,
    comment: data.comment || null,
    timestamp: new Date().toISOString(),
  });

  const { error } = await supabase.from("applications").update({
    pipeline_stage: data.stage,
    pipeline_history: history,
    updated_at: new Date().toISOString(),
  }).eq("id", data.id);

  if (error) throw new Error(`adminUpdatePipelineStage: ${error.message}`);
  return { ok: true };
}

// ─── Candidate self-service profile ──────────────────────────────────────────

export type CandidateProfileResponse = {
  candidate: AdminApplicationDetail | null;
  isValidCode: boolean;
  requiredCode: string;
  allApplicationsForCooldown: AdminApplicationRow[];
};

export async function getClientCandidateProfile({
  data,
}: {
  data: {
    id: string;
    code?: string | null;
  };
}): Promise<CandidateProfileResponse> {
  const empty = { candidate: null, isValidCode: false, requiredCode: "", allApplicationsForCooldown: [] };
  if (!data.code) return empty;
  const res = await fetch(`/api/candidate?id=${encodeURIComponent(data.id)}&code=${encodeURIComponent(data.code)}`, { cache: "no-store" });
  if (res.status === 403) return empty;
  if (!res.ok) throw new Error("Dossier temporarily unavailable. Please try again.");
  const result = await res.json();
  if (!result.isValidCode || !result.candidate) return empty;
  return { ...empty, candidate: rowToAdminDetail(result.candidate), isValidCode: true, requiredCode: data.code };
}

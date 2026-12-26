import type { Offer, OfferWithPhone } from "./offers.types";
import { supabase } from "@/integrations/supabase/client";
import { BUILT_IN_OFFERS } from "./data";

// ─── Public projection ──────────────────────────────────────────────────────
// Employer names are shown on the public site, so a stored offer goes out as
// written. The only field held back is the HR phone number, which is for the
// admin and the employer, not for the page.

function scrubOfferForPublic(offer: OfferWithPhone): Offer {
  const { hr_phone: _hp, ...rest } = offer;
  return rest;
}

// ─── Internal: fetch all offers from Supabase ────────────────────────────────

async function getStoredOffers(): Promise<OfferWithPhone[]> {
  try {
    const { data, error } = await supabase
      .from("offers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("[QuickHire] Supabase offers fetch error, falling back:", error.message);
      return [...BUILT_IN_OFFERS];
    }

    if (!data || data.length === 0) {
      return [...BUILT_IN_OFFERS];
    }

    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      company: row.company,
      employer_id: row.employer_id ?? null,
      category: row.category,
      language: row.language ?? null,
      salary_text: row.salary_text ?? "TBC",
      salary_min: row.salary_min ?? null,
      location: row.location,
      shift_type: row.shift_type ?? null,
      interview_mode: row.interview_mode ?? null,
      interview_days: row.interview_days ?? null,
      interview_place: row.interview_place ?? null,
      summary: row.summary ?? "",
      description: row.description ?? "",
      requirements: Array.isArray(row.requirements) ? row.requirements : [],
      benefits: Array.isArray(row.benefits) ? row.benefits : [],
      form_schema: (row.form_schema as { voice_notes?: { lang: string; prompt: string }[] }) ?? {},
      hr_phone: row.hr_phone ?? null,
      status: row.status ?? "active",
      featured: row.featured ?? false,
      created_at: row.created_at,
    })) as OfferWithPhone[];
  } catch (err) {
    console.warn("[QuickHire] getStoredOffers unexpected error:", err);
    return [...BUILT_IN_OFFERS];
  }
}

// ─── Public: list active offers (scrubbed) ───────────────────────────────────

export async function listOffers(): Promise<Offer[]> {
  const offers = await getStoredOffers();
  return offers
    .filter((o) => o.status === "active")
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    .map((o) => scrubOfferForPublic(o));
}

export async function getOfferBySlug({ data }: { data: { slug: string } }): Promise<Offer | null> {
  try {
    const { data: row, error } = await supabase
      .from("offers")
      .select("*")
      .eq("slug", data.slug)
      .eq("status", "active")
      .maybeSingle();

    if (error || !row) return null;

    const offer: OfferWithPhone = {
      id: row.id,
      slug: row.slug,
      title: row.title,
      company: row.company,
      category: row.category,
      language: row.language ?? null,
      salary_text: row.salary_text ?? "TBC",
      salary_min: row.salary_min ?? null,
      location: row.location,
      shift_type: row.shift_type ?? null,
      interview_mode: row.interview_mode ?? null,
      interview_days: row.interview_days ?? null,
      interview_place: row.interview_place ?? null,
      summary: row.summary ?? "",
      description: row.description ?? "",
      requirements: Array.isArray(row.requirements) ? row.requirements : [],
      benefits: Array.isArray(row.benefits) ? row.benefits : [],
      form_schema: (row.form_schema as { voice_notes?: { lang: string; prompt: string }[] }) ?? {},
      hr_phone: row.hr_phone ?? null,
      status: row.status ?? "active",
      featured: row.featured ?? false,
      created_at: row.created_at,
    };

    return scrubOfferForPublic(offer);
  } catch (err) {
    console.warn("[QuickHire] getOfferBySlug error:", err);
    return null;
  }
}

// ─── Admin: list all offers (unredacted) ─────────────────────────────────────

export async function adminListOffers(): Promise<OfferWithPhone[]> {
  return getStoredOffers();
}

// ─── Admin: create or update an offer ────────────────────────────────────────

export async function upsertOffer({ data }: {
  data: Partial<OfferWithPhone> & { slug: string; title: string; company: string };
}): Promise<{ id: string }> {
  if (data.id) {
    // Update existing
    const { error } = await supabase
      .from("offers")
      .update({
        slug: data.slug,
        title: data.title,
        company: data.company,
        category: data.category ?? "Sales Representative",
        language: data.language ?? null,
        salary_text: data.salary_text ?? "TBC",
        salary_min: data.salary_min ?? null,
        location: data.location ?? "Cairo",
        shift_type: data.shift_type ?? null,
        summary: data.summary ?? "",
        description: data.description ?? "",
        requirements: data.requirements ?? [],
        benefits: data.benefits ?? [],
        form_schema: data.form_schema ?? {},
        hr_phone: data.hr_phone ?? null,
        status: data.status ?? "active",
        featured: data.featured ?? false,
      })
      .eq("id", data.id);

    if (error) throw new Error(`Failed to update offer: ${error.message}`);
    return { id: data.id };
  }

  // Insert new
  const { data: inserted, error } = await supabase
    .from("offers")
    .insert({
      slug: data.slug,
      title: data.title,
      company: data.company,
      category: data.category ?? "Sales Representative",
      language: data.language ?? null,
      salary_text: data.salary_text ?? "TBC",
      salary_min: data.salary_min ?? null,
      location: data.location ?? "Cairo",
      shift_type: data.shift_type ?? null,
      summary: data.summary ?? "",
      description: data.description ?? "",
      requirements: data.requirements ?? [],
      benefits: data.benefits ?? [],
      form_schema: data.form_schema ?? {},
      hr_phone: data.hr_phone ?? null,
      status: data.status ?? "active",
      featured: data.featured ?? false,
    })
    .select("id")
    .single();

  if (error || !inserted) throw new Error(`Failed to insert offer: ${error?.message}`);
  return { id: inserted.id };
}

// ─── Admin: delete offer ──────────────────────────────────────────────────────

export async function deleteOffer({ data }: { data: { id: string } }): Promise<{ ok: boolean }> {
  const { data: removed, error } = await supabase
    .from("offers")
    .delete()
    .eq("id", data.id)
    .select("id");
  if (error) throw new Error(`Failed to delete offer: ${error.message}`);
  if (!removed || removed.length === 0) {
    throw new Error("Nothing was deleted. Your admin session may have expired - sign in again and retry.");
  }
  return { ok: true };
}

import { createClient } from "@supabase/supabase-js";

export const config = {
  runtime: "nodejs",
};

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_ANON =
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "sb_publishable_TWz1_heoGieMx9uPYhnj3Q_lgvJ_cGH";

// Cheap probe: which region this function ran in, and how long one round trip
// to Supabase took from inside it. Used to judge region distance, and as a
// warm-ping target that costs nothing.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(_req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  const started = Date.now();
  let supabaseMs: number | null = null;
  let supabaseOk = false;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false } });
    const t0 = Date.now();
    const { error } = await supabase.from("offers").select("id", { count: "exact", head: true });
    supabaseMs = Date.now() - t0;
    supabaseOk = !error;
  } catch {
    supabaseOk = false;
  }
  res.status(200).json({
    ok: true,
    region: process.env.VERCEL_REGION || null,
    supabaseUrl: SUPABASE_URL.replace(/^https:\/\/([a-z0-9]+)\..*$/i, "$1"),
    supabaseMs,
    supabaseOk,
    totalMs: Date.now() - started,
  });
}

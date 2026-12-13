import { createClient } from "@supabase/supabase-js";

export const config = { runtime: "nodejs" };

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

const ENDPOINT = "https://openrouter.ai/api/v1/responses";
const MODEL = "meta/muse-ember-1.1:free";
const TIMEOUT_MS = 45_000;

function sanitize(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const scrubbed = value
    .replace(/sk-[A-Za-z0-9_\-]{8,}/g, "[redacted]")
    .replace(/[A-Za-z0-9+/=]{40,}/g, "[redacted]")
    .replace(/\s+/g, " ")
    .trim();
  return scrubbed ? scrubbed.slice(0, 220) : null;
}

function silentWavBase64(): string {
  const sampleRate = 16000;
  const samples = Math.floor(sampleRate * 0.3);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples * 2, 40);
  return buffer.toString("base64");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function resolveAdmin(supabase: any, req: any) {
  const header = String(req.headers?.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  const user = data.user;
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  return Boolean(roleRow) || user.app_metadata?.role === "admin" ? user : null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function probe(apiKey: string, provider: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://quickhire-egypt.vercel.app",
        "X-Title": "QuickHire audio routing probe",
      },
      body: JSON.stringify({
        model: MODEL,
        ...(provider ? { provider } : {}),
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: "Reply with the single word ready." },
              { type: "input_audio", input_audio: { data: silentWavBase64(), format: "wav" } },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });
    const body: any = await res.json().catch(() => null);
    const message = sanitize(body?.error?.message);
    return {
      http: res.status,
      provider_message: message,
      mentions_balance: /balance|credits?|\\$0\\.50/i.test(message ?? ""),
      mentions_no_endpoints: /no endpoints|no provider|not available|model.*-2|deprecat/i.test(message ?? ""),
    };
  } catch (err) {
    return {
      http: 0,
      provider_message: err instanceof Error ? err.message : "request failed",
      mentions_balance: false,
      mentions_no_endpoints: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  if (!SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ error: "Diagnostics unavailable." });

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const admin = await resolveAdmin(supabase, req);
  if (!admin) return res.status(401).json({ error: "Admin only." });

  const apiKey = (process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || "").trim();
  if (!apiKey) return res.status(503).json({ error: "OPENROUTER_API_KEY is not set." });

  const noProvider = await probe(apiKey, undefined);
  const maxPriceOnly = await probe(apiKey, { max_price: { prompt: 0, completion: 0 } });
  const sortByPrice = await probe(apiKey, { sort: { by: "price" } });

  return res.status(200).json({
    checked_at: new Date().toISOString(),
    model: MODEL,
    shape_1_no_provider_block: noProvider,
    shape_2_max_price_only: maxPriceOnly,
    shape_3_sort_by_price: sortByPrice,
  });
}

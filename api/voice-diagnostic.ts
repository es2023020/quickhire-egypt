import { createClient } from "@supabase/supabase-js";

export const config = {
  runtime: "nodejs",
};

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

const OPENROUTER_KEY_URL = "https://openrouter.ai/api/v1/key";
const RESPONSES_ENDPOINT = "https://openrouter.ai/api/v1/responses";
const FREE_MODEL = "meta/muse-ember-1.1:free";
const PIN = { only: ["google-vertex/global"], order: ["google-vertex/global"], allow_fallbacks: false };
const TIMEOUT_MS = 45_000;

// Everything this endpoint returns is a status code and, at most, the provider's
// own message field. Messages are scrubbed of anything that looks like a key or a
// long encoded blob, and the audio used here is silence generated in code, so no
// candidate recording can ever reach this output.
function sanitizeMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const scrubbed = value
    .replace(/sk-[A-Za-z0-9_\-]{8,}/g, "[redacted]")
    .replace(/[A-Za-z0-9+/=]{40,}/g, "[redacted]")
    .replace(/\s+/g, " ")
    .trim();
  return scrubbed ? scrubbed.slice(0, 200) : null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function callJson(url: string, init: RequestInit): Promise<{ http: number; body: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const body: any = await res.json().catch(() => null);
    return { http: res.status, body };
  } catch (err) {
    return { http: 0, body: { error: { message: err instanceof Error ? err.message : "request failed" } } };
  } finally {
    clearTimeout(timer);
  }
}

// A 0.3 second silent 16 kHz mono wav, built here so the audio probe carries no
// candidate data.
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
  const isAdmin = Boolean(roleRow) || user.app_metadata?.role === "admin";
  return isAdmin ? user : null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Diagnostics unavailable." });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const admin = await resolveAdmin(supabase, req);
  if (!admin) {
    return res.status(401).json({ error: "Sign in as a QuickHire admin to run diagnostics." });
  }

  const apiKey = (process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(503).json({ error: "OPENROUTER_API_KEY is not set on the server." });
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "HTTP-Referer": "https://quickhire-egypt.vercel.app",
    "X-Title": "QuickHire voice diagnostics",
  };

  const textBody = (withPin: boolean) => JSON.stringify({
    model: FREE_MODEL,
    ...(withPin ? { provider: PIN } : {}),
    input: [{ role: "user", content: [{ type: "input_text", text: "Reply with the single word ready." }] }],
  });

  const audioBody = JSON.stringify({
    model: FREE_MODEL,
    input: [{
      role: "user",
      content: [
        { type: "input_text", text: "Reply with the single word ready." },
        { type: "input_audio", input_audio: { data: silentWavBase64(), format: "wav" } },
      ],
    }],
  });

  try {
    const keyInfo = await callJson(OPENROUTER_KEY_URL, { method: "GET", headers });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const kd: any = keyInfo.body?.data || keyInfo.body || {};

    const textNoPin = await callJson(RESPONSES_ENDPOINT, { method: "POST", headers, body: textBody(false) });
    const textWithPin = await callJson(RESPONSES_ENDPOINT, { method: "POST", headers, body: textBody(true) });
    const audioNoPin = await callJson(RESPONSES_ENDPOINT, { method: "POST", headers, body: audioBody });

    return res.status(200).json({
      checked_at: new Date().toISOString(),
      model: FREE_MODEL,
      key: {
        http: keyInfo.http,
        is_free_tier: typeof kd.is_free_tier === "boolean" ? kd.is_free_tier : null,
        free_model_daily_requests: kd.free_model_daily_requests
          ? {
              used: kd.free_model_daily_requests.used ?? null,
              limit: kd.free_model_daily_requests.limit ?? null,
              remaining: kd.free_model_daily_requests.remaining ?? null,
            }
          : null,
        limit_remaining: kd.limit_remaining ?? null,
        usage_daily: kd.usage_daily ?? null,
        message: sanitizeMessage(keyInfo.body?.error?.message),
      },
      text_no_pin: {
        http: textNoPin.http,
        provider_message: sanitizeMessage(textNoPin.body?.error?.message),
      },
      text_with_vertex_pin: {
        http: textWithPin.http,
        provider_message: sanitizeMessage(textWithPin.body?.error?.message),
      },
      audio_no_pin: {
        http: audioNoPin.http,
        provider_message: sanitizeMessage(audioNoPin.body?.error?.message),
      },
    });
  } catch (err) {
    console.error("[QuickHire diagnostic] failed", err instanceof Error ? err.message : err);
    return res.status(500).json({ error: "Diagnostics failed to run." });
  }
}

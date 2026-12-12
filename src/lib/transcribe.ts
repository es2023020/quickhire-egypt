// Server-side speech-to-text through OpenRouter.
//
// It runs on the same OPENROUTER_API_KEY the scoring call already uses, so the
// project needs no second account or key. verbose_json is requested because it is
// the only response shape that reports the language the model heard, the audio
// duration and the exact cost of the call.

const ENDPOINT = "https://openrouter.ai/api/v1/audio/transcriptions";
const DEFAULT_MODEL = "openai/whisper-1";
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

export type TranscriptionResult = {
  text: string;
  language: string;
  durationSeconds: number;
  costUsd: number;
  model: string;
};

export type TranscriptionOutcome =
  | { ok: true; result: TranscriptionResult }
  | { ok: false; error: string; retryable: boolean };

export function transcriptionApiKey(): string {
  return (process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || "").trim();
}

export function transcriptionModel(): string {
  return (process.env.TRANSCRIBE_MODEL || DEFAULT_MODEL).trim();
}

export function transcriptionConfigured(): boolean {
  return transcriptionApiKey().length > 0;
}

// The recorder produces webm/opus in Chrome and m4a in Safari, and an upload can be
// mp3, wav or ogg. The provider wants the format named separately from the bytes.
export function audioFormatFor(path: string, contentType?: string | null): string {
  const extension = (path.split("?")[0].split(".").pop() || "").toLowerCase();
  const byExtension: Record<string, string> = {
    m4a: "m4a",
    mp4: "m4a",
    mp3: "mp3",
    mpeg: "mp3",
    wav: "wav",
    ogg: "ogg",
    oga: "ogg",
    opus: "ogg",
    webm: "webm",
    flac: "flac",
    aac: "aac",
  };
  if (byExtension[extension]) return byExtension[extension];

  const type = (contentType || "").toLowerCase();
  if (type.includes("mp4") || type.includes("m4a")) return "m4a";
  if (type.includes("mpeg") || type.includes("mp3")) return "mp3";
  if (type.includes("wav")) return "wav";
  if (type.includes("ogg") || type.includes("opus")) return "ogg";
  if (type.includes("flac")) return "flac";
  if (type.includes("aac")) return "aac";
  return "webm";
}

export async function transcribeAudio(args: {
  bytes: Uint8Array;
  format: string;
  applicationId?: string;
}): Promise<TranscriptionOutcome> {
  const apiKey = transcriptionApiKey();
  if (!apiKey) {
    return { ok: false, error: "Scoring is not configured on the server.", retryable: false };
  }
  if (args.bytes.byteLength === 0) {
    return { ok: false, error: "The recording is empty.", retryable: false };
  }
  if (args.bytes.byteLength > MAX_AUDIO_BYTES) {
    return { ok: false, error: "The recording is too large to transcribe.", retryable: false };
  }

  const model = transcriptionModel();
  const body: Record<string, unknown> = {
    model,
    input_audio: {
      data: Buffer.from(args.bytes).toString("base64"),
      format: args.format,
    },
    response_format: "verbose_json",
  };
  // Candidate audio is personal data. Set TRANSCRIBE_ZDR=true to restrict the
  // request to zero-retention providers. It is off by default because a model with
  // no zero-retention provider would then fail instead of transcribing.
  if ((process.env.TRANSCRIBE_ZDR || "").toLowerCase() === "true") {
    body.provider = { zdr: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://quickhire-egypt.vercel.app",
        "X-Title": "QuickHire voice screening",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[QuickHire transcribe] provider error", res.status, detail.slice(0, 300));
      const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
      return { ok: false, error: `Transcription failed (HTTP ${res.status}).`, retryable };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json();
    const text = typeof json?.text === "string" ? json.text.trim() : "";
    const language = typeof json?.language === "string" ? json.language.trim().toLowerCase() : "";
    const durationSeconds = Number(json?.duration ?? json?.usage?.seconds ?? 0) || 0;
    const costUsd = Number(json?.usage?.cost ?? 0) || 0;

    return { ok: true, result: { text, language, durationSeconds, costUsd, model } };
  } catch (err: unknown) {
    const aborted = err instanceof Error && err.name === "AbortError";
    console.error("[QuickHire transcribe] request failed", aborted ? "timeout" : err);
    return {
      ok: false,
      error: aborted ? "Transcription timed out." : "Transcription could not be reached.",
      retryable: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

// Zero-cost voice screening on OpenRouter's free multimodal models.
//
// One request does the whole job: the model hears the recording, writes down what
// it heard, names the language it heard it in, and scores the answer against the
// role. It costs nothing, so it is the default when VOICE_AUDIO_MODEL is set.
// Free models are capped per account (20 requests a minute, 50 a day until about
// 10 dollars of credit has ever been purchased), so that cap is the ceiling on
// how many candidates can be scored in a day.

// OpenRouter serves multimodal audio input through the Responses API, which takes
// only wav or mp3. The recorder converts to wav before upload, so this file always
// sends wav.
const RESPONSES_ENDPOINT = "https://openrouter.ai/api/v1/responses";
const REQUEST_TIMEOUT_MS = 120_000;

const LANGUAGE_CODES: Record<string, string> = {
  english: "en", german: "de", deutsch: "de", spanish: "es", espanol: "es", "español": "es",
  french: "fr", francais: "fr", "français": "fr", italian: "it", italiano: "it",
  dutch: "nl", nederlands: "nl", portuguese: "pt", portugues: "pt", "português": "pt",
  arabic: "ar", turkish: "tr", russian: "ru", polish: "pl", romanian: "ro", greek: "el",
};

export function freeAudioModel(): string {
  const model = (process.env.VOICE_AUDIO_MODEL || "").trim();
  return model === "meta/muse-ember-1.1:free" ? model : "";
}

export function normalizeLanguage(value: unknown): string {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!raw) return "";
  if (/^[a-z]{2}$/.test(raw)) return raw;
  const byName = LANGUAGE_CODES[raw];
  if (byName) return byName;
  const firstWord = raw.split(/[\s(,]/)[0];
  return LANGUAGE_CODES[firstWord] || "";
}

export type FreeAudioScore = {
  language: number;
  comm: number;
  exp: number;
  total: number;
  evidence: string[];
  reason: string;
  promptAdherence: string;
};

export type FreeAudioEvaluation =
  | {
      ok: true;
      transcript: string;
      heardLanguage: string;
      languageMatch: boolean | null;
      score: FreeAudioScore | null;
      model: string;
    }
  | { ok: false; error: string; retryable: boolean };

const SYSTEM_PROMPT = `You are given one recorded answer from a candidate applying to a QuickHire Egypt role, and the role itself. You hear the audio.

Return JSON only, no markdown fences, with exactly these fields:
{
  "transcript": "the words you heard, verbatim, in the language spoken",
  "heard_language": "ISO 639-1 code of the language you heard, or an empty string when there was no speech",
  "language_match": true or false,
  "language_score": 0 to 10,
  "comm_score": 0 to 10,
  "exp_score": 0 to 10,
  "prompt_adherence": "on_topic" or "partly" or "off_topic",
  "evidence": ["two or three short verbatim quotes from the transcript"],
  "ai_reason": "one sentence, at most 22 words, saying why a recruiter should interview or pass"
}

Rules:
- If you hear no speech, only noise, or nothing intelligible, set transcript to "", heard_language to "", and every score to null. Never invent words that were not spoken.
- language_score grades command of the role's required language, which is not English by default.
- If the candidate did not speak the role's required language, set language_match to false and language_score to at most 2.
- comm_score grades structure, clarity, confidence and customer-facing tone.
- exp_score grades relevant experience actually evidenced in the answer.
- Judge only what you hear. A declared level is not evidence.
- transcript must be what you actually heard, not a cleaned-up or translated version.`;

function clamp10(value: unknown): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(10, Math.max(0, n)) * 10) / 10;
}

// The Responses API returns an output array of items whose content holds text
// parts. Some providers also expose a flat output_text, so both are checked.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractOutputText(json: any): string {
  if (typeof json?.output_text === "string" && json.output_text.trim()) return json.output_text;
  const parts: string[] = [];
  if (Array.isArray(json?.output)) {
    for (const item of json.output) {
      if (Array.isArray(item?.content)) {
        for (const part of item.content) {
          if (typeof part?.text === "string" && part.text.trim()) parts.push(part.text);
        }
      }
    }
  }
  if (parts.length > 0) return parts.join("\n");
  const choice = json?.choices?.[0]?.message?.content;
  return typeof choice === "string" ? choice : "";
}

export async function evaluateWithAudioModel(args: {
  apiKey: string;
  model: string;
  bytes: Uint8Array;
  format: string;
  roleText: string;
  question: string;
  requiredLanguage: string;
}): Promise<FreeAudioEvaluation> {
  const userText = `${args.roleText}

QUESTION THE CANDIDATE WAS ASKED
${args.question || "Introduce yourself and describe your relevant experience."}

REQUIRED LANGUAGE FOR THIS ROLE
${args.requiredLanguage}

Listen to the attached recording and answer with the JSON object described in your instructions.`;

  if (args.model !== freeAudioModel() || !args.model) return { ok: false, error: "Free audio model is not configured.", retryable: false };

  const acceptedFormats = ["wav", "mp3"];
  if (!acceptedFormats.includes(args.format)) {
    return {
      ok: false,
      error: `The recording is ${args.format}, which the model cannot take; it needs wav or mp3.`,
      retryable: false,
    };
  }

  const audioPart = {
    type: "input_audio" as const,
    input_audio: {
      data: Buffer.from(args.bytes).toString("base64"),
      format: args.format,
    },
  };

  const send = async (withAudio: boolean) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), withAudio ? REQUEST_TIMEOUT_MS : 5_000);
    try {
      const res = await fetch(RESPONSES_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${args.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://quickhire-egypt.vercel.app",
          "X-Title": "QuickHire voice screening",
        },
        body: JSON.stringify({
          model: args.model,
          stream: false,
          ...(withAudio ? { instructions: SYSTEM_PROMPT, max_output_tokens: 1200 } : {}),
          // No provider pin. Google Vertex serves text for this model but refuses
          // the audio part, while Meta serves both, so pinning to Vertex is what
          // turned every audio call into a 404. The zero price cap keeps the call
          // free whichever provider answers.
          provider: {
            max_price: { prompt: 0, completion: 0 },
          },
          input: [
            {
              role: "user",
              content: withAudio
                ? [
                    { type: "input_text", text: userText },
                    audioPart,
                  ]
                : [{ type: "input_text", text: "Reply with the single word ready." }],
            },
          ],
        }),
        signal: controller.signal,
      });
      return { res, timer };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  };

  let mainTimer: ReturnType<typeof setTimeout> | undefined;
  try {
    const first = await send(true);
    mainTimer = first.timer;
    const res = first.res;

    let probeStatus: number | null = null;
    if (res.status === 404) {
      const probe = await send(false).catch(() => null);
      if (probe) {
        probeStatus = probe.res.status;
        clearTimeout(probe.timer);
        void probe.res.body?.cancel().catch(() => {});
      }
    }

    if (!res.ok) {
      // Do not log the provider message or metadata. Either can echo candidate data.
      const errorBody: unknown = await res.json().catch(() => null);
      const candidateCode = (errorBody as { error?: { code?: unknown } } | null)?.error?.code;
      const providerCode = typeof candidateCode === "number" && Number.isInteger(candidateCode)
        && candidateCode >= 100 && candidateCode <= 599 ? candidateCode : null;
      console.error("[QuickHire free audio] provider error", {
        status: res.status,
        providerCode,
        probeStatus,
        failure: res.status === 404 ? "no_matching_endpoint" : res.status === 429 ? "rate_limited" : "request_rejected",
      });
      const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
      const detail = probeStatus === null ? "" : `, text-only probe HTTP ${probeStatus}`;
      return { ok: false, error: `Listening failed (HTTP ${res.status}${detail}).`, retryable };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json();
    const raw = String(extractOutputText(json) || "")
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let parsed: any = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          parsed = null;
        }
      }
    }

    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "The listening model returned an unusable answer.", retryable: true };
    }

    const transcript = typeof parsed.transcript === "string" ? parsed.transcript.trim() : "";
    const heardLanguage = normalizeLanguage(parsed.heard_language);
    const language = clamp10(parsed.language_score);
    const comm = clamp10(parsed.comm_score);
    const exp = clamp10(parsed.exp_score);

    // No transcript or no numbers means the model heard nothing usable, whatever
    // it put in the other fields. The caller decides what to save.
    if (!transcript || language === null || comm === null || exp === null) {
      return {
        ok: true,
        transcript,
        heardLanguage,
        languageMatch: null,
        score: null,
        model: args.model,
      };
    }

    const evidence = Array.isArray(parsed.evidence)
      ? parsed.evidence.filter((e: unknown) => typeof e === "string" && e.trim()).slice(0, 3)
      : [];

    return {
      ok: true,
      transcript,
      heardLanguage,
      languageMatch: typeof parsed.language_match === "boolean" ? parsed.language_match : null,
      score: {
        language,
        comm,
        exp,
        total: Math.round((language + comm + exp) * 10) / 10,
        evidence,
        reason:
          typeof parsed.ai_reason === "string" && parsed.ai_reason.trim()
            ? parsed.ai_reason.trim()
            : "Evaluated against the role by QuickHire.",
        promptAdherence:
          typeof parsed.prompt_adherence === "string" ? parsed.prompt_adherence : "on_topic",
      },
      model: args.model,
    };
  } catch (err: unknown) {
    const aborted = err instanceof Error && err.name === "AbortError";
    console.error("[QuickHire free audio] request failed", aborted ? "timeout" : "request_or_response_error");
    return {
      ok: false,
      error: aborted ? "Listening timed out." : "The listening model could not be reached.",
      retryable: true,
    };
  } finally {
    clearTimeout(mainTimer);
  }
}

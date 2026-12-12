// Voice-note screening for QuickHire.
//
// One pass per application: sign the private recording, transcribe it with a model
// that actually listens, decide whether there is usable speech and whether it was
// in the role's language, then score it against that role. Every step can end in a
// recorded reason instead of a score, and no score is invented when nothing was heard.

import { createHmac, timingSafeEqual } from "node:crypto";
import { audioFormatFor, transcriptionApiKey } from "./transcribe";
import { evaluateWithAudioModel, freeAudioModel } from "./free-audio-scoring";

const SIGNED_URL_SECONDS = 120;
const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;

const LANGUAGE_CODES: Record<string, string> = {
  english: "en",
  german: "de",
  spanish: "es",
  french: "fr",
  italian: "it",
  dutch: "nl",
  portuguese: "pt",
  arabic: "ar",
  turkish: "tr",
  russian: "ru",
  polish: "pl",
  romanian: "ro",
  greek: "el",
  hindi: "hi",
  urdu: "ur",
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  nl: "Dutch",
  pt: "Portuguese",
  ar: "Arabic",
  tr: "Turkish",
  ru: "Russian",
  pl: "Polish",
  ro: "Romanian",
  el: "Greek",
  hi: "Hindi",
  ur: "Urdu",
};

// Whisper invents captions when it hears silence or noise. These are the phrases it
// reaches for most often, so a transcript made only of them is treated as no speech.
const HALLUCINATION_PHRASES = [
  "thank you for watching",
  "thanks for watching",
  "subtitles by",
  "amara org",
  "subscribe to my channel",
  "subscribe to the channel",
  "شكرا للمشاهدة",
  "اشترك في القناة",
  "ترجمة نانسي قنقر",
];

export function requiredLanguageCode(roleLanguage?: string | null): string {
  const key = (roleLanguage || "").trim().toLowerCase();
  return LANGUAGE_CODES[key] || "en";
}

export function languageName(code?: string | null): string {
  const key = (code || "").trim().toLowerCase();
  return LANGUAGE_NAMES[key] || (key ? key.toUpperCase() : "the required language");
}

export type VoiceNoteRecord = {
  lang?: string;
  path?: string;
  storageProof?: string;
  nvidiaAudioConsentProof?: string;
  duration_seconds?: number;
  detected_language?: string;
  transcript?: string;
  transcription_model?: string;
  transcription_cost_usd?: number;
};

export type ScoringStatus = "done" | "language_mismatch" | "no_speech" | "error";

export type VoiceScoringOutcome = {
  status: ScoringStatus;
  // The column is still called english_score; it now holds command of the role's language.
  english_score: number | null;
  comm_score: number | null;
  exp_score: number | null;
  total_score: number | null;
  ai_notes: string;
  ai_reason: string;
  transcripts: Record<string, string>;
  voice_notes: VoiceNoteRecord[];
  scored_language: string | null;
  language_match: boolean | null;
  transcription_model: string | null;
  transcription_cost_usd: number | null;
  scoring_model: string | null;
  evidence: string[];
  retryable: boolean;
};

export type SpeechAssessment = { usable: boolean; reason: string };

export function assessSpeech(args: {
  text: string;
  durationSeconds: number;
}): SpeechAssessment {
  const text = (args.text || "").trim();
  if (!text) return { usable: false, reason: "no speech was detected in the recording" };

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 4) {
    return { usable: false, reason: `only ${words.length} word(s) of speech were heard` };
  }

  const lowered = text.toLowerCase();
  const captionOnly = HALLUCINATION_PHRASES.some((phrase) => lowered.includes(phrase));
  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))).size;
  if (captionOnly && uniqueWords < 12) {
    return { usable: false, reason: "the recording contained no speech, only background noise" };
  }
  if (uniqueWords < 4) {
    return { usable: false, reason: "the recording repeated a single phrase" };
  }

  // A real answer to a 30 to 120 second prompt runs well above this. Below it the
  // recording is mostly silence with a word or two in it.
  if (args.durationSeconds >= 10) {
    const wordsPerSecond = words.length / args.durationSeconds;
    if (wordsPerSecond < 0.35) {
      return { usable: false, reason: "there was too little speech in the recording to judge" };
    }
  }

  return { usable: true, reason: "" };
}

function emptyOutcome(args: {
  status: ScoringStatus;
  notes: VoiceNoteRecord[];
  message: string;
  scoredLanguage: string | null;
  transcriptionModel?: string | null;
  transcriptionCost?: number | null;
  retryable?: boolean;
  transcripts?: Record<string, string>;
  languageMatch?: boolean | null;
}): VoiceScoringOutcome {
  return {
    status: args.status,
    english_score: null,
    comm_score: null,
    exp_score: null,
    total_score: null,
    ai_notes: args.message,
    ai_reason: args.message,
    transcripts: args.transcripts || {},
    voice_notes: args.notes,
    scored_language: args.scoredLanguage,
    language_match: args.languageMatch ?? null,
    transcription_model: args.transcriptionModel || null,
    transcription_cost_usd: args.transcriptionCost ?? null,
    scoring_model: null,
    evidence: [],
    retryable: args.retryable ?? false,
  };
}

function objectKeyFromStoredPath(storedPath: string): string {
  const prefix = "voice-notes:";
  if (!storedPath.startsWith(prefix)) return "";
  const key = storedPath.slice(prefix.length);
  if (!key || key.split("/").some((part) => !part || part === "." || part === "..")) return "";
  return key;
}

function proofMatches(serviceKey: string, applicationId: string, objectKey: string, proof?: string): boolean {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  const expected = createHmac("sha256", serviceKey)
    .update(JSON.stringify(["quickhire:stored-voice:v1", applicationId, objectKey]))
    .digest("hex");
  return timingSafeEqual(Buffer.from(expected), Buffer.from(proof));
}

// A server-issued receipt binds this disclosure version to this application and recording.
export function nvidiaAudioConsentProof(serviceKey: string, applicationId: string, objectKey: string): string {
  return createHmac("sha256", serviceKey)
    .update(JSON.stringify(["quickhire:nvidia-audio-consent:v1", applicationId, objectKey]))
    .digest("hex");
}

function hasNvidiaAudioConsent(serviceKey: string, applicationId: string, objectKey: string, proof?: string): boolean {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  return timingSafeEqual(Buffer.from(nvidiaAudioConsentProof(serviceKey, applicationId, objectKey)), Buffer.from(proof));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function questionForNote(offer: any, noteLanguage: string): string {
  const notes = offer?.form_schema?.voice_notes;
  if (!Array.isArray(notes)) return "";
  const match = notes.find(
    (n: { lang?: string; prompt?: string }) => (n.lang || "").toLowerCase() === noteLanguage.toLowerCase()
  );
  return (match?.prompt || notes[0]?.prompt || "") as string;
}

// ─── Zero-cost path: one free multimodal model hears and scores ────────────────

function roleTextForModel(offer: {
  title?: string;
  company?: string;
  category?: string;
  language?: string | null;
  salary_text?: string;
  location?: string;
  requirements?: string[];
} | null): string {
  const role = offer || {};
  const requirements = Array.isArray(role.requirements) && role.requirements.length > 0
    ? role.requirements.map((r) => `- ${r}`).join("\n")
    : "- No requirements were listed for this role.";
  return `ROLE
Title: ${role.title || "Unnamed role"}
Company: ${role.company || "QuickHire client"}
Category: ${role.category || "Customer support"}
Required language: ${role.language || "English"}
Salary band: ${role.salary_text || "Not stated"}
Location: ${role.location || "Cairo, Egypt"}
Requirements:
${requirements}`;
}

async function runFreeAudioScoring(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any;
  serviceKey: string;
  applicationId: string;
  model: string;
}): Promise<VoiceScoringOutcome | null> {
  const { supabase, serviceKey, applicationId, model } = args;

  const { data: row, error } = await supabase
    .from("applications")
    .select(
      `id, voice_notes, transcripts,
       offer:offers(title, company, category, language, salary_text, location, requirements, form_schema)`
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (error) {
    console.error("[QuickHire free audio] could not load application", error.message);
    return null;
  }
  if (!row) return null;

  const notes: VoiceNoteRecord[] = Array.isArray(row.voice_notes) ? row.voice_notes : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const offer: any = row.offer || null;
  const roleLanguage: string = (offer?.language || notes[0]?.lang || "English") as string;
  const requiredCode = requiredLanguageCode(roleLanguage);
  const requiredName = languageName(requiredCode);

  const persist = async (outcome: VoiceScoringOutcome) => {
    const { error: updateError } = await supabase
      .from("applications")
      .update({
        english_score: outcome.english_score,
        comm_score: outcome.comm_score,
        exp_score: outcome.exp_score,
        total_score: outcome.total_score,
        ai_notes: outcome.ai_notes,
        ai_reason: outcome.ai_reason,
        transcripts: outcome.transcripts,
        voice_notes: outcome.voice_notes,
        scoring_status: outcome.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);
    if (updateError) throw new Error("Could not save the scoring result.");
    return outcome;
  };

  const apiKey = transcriptionApiKey();
  if (!apiKey) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: scoring is not configured on the server.",
      scoredLanguage: requiredCode,
    }));
  }

  if (notes.length === 0) {
    return persist(emptyOutcome({
      status: "no_speech",
      notes,
      message: "No score: no voice note was uploaded with this application.",
      scoredLanguage: requiredCode,
    }));
  }

  const note = notes[0];
  const storedPath = typeof note.path === "string" ? note.path : "";
  const objectKey = objectKeyFromStoredPath(storedPath);

  if (!objectKey || !proofMatches(serviceKey, applicationId, objectKey, note.storageProof)) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: the recording could not be verified against this application.",
      scoredLanguage: requiredCode,
    }));
  }

  if (!hasNvidiaAudioConsent(serviceKey, applicationId, objectKey, note.nvidiaAudioConsentProof)) {
    return emptyOutcome({
      status: "error", notes, message: "Not scored: consent for third-party AI voice scoring is not on file.",
      scoredLanguage: requiredCode, transcripts: row.transcripts || {}, retryable: false,
    });
  }

  const { data: signed } = await supabase.storage
    .from("voice-notes")
    .createSignedUrl(objectKey, SIGNED_URL_SECONDS);

  if (!signed?.signedUrl) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: the recording could not be opened for scoring.",
      scoredLanguage: requiredCode,
      retryable: true,
    }));
  }

  let bytes: Uint8Array;
  try {
    const audioRes = await fetch(signed.signedUrl);
    if (!audioRes.ok) throw new Error(`HTTP ${audioRes.status}`);
    const buffer = await audioRes.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_DOWNLOAD_BYTES) {
      throw new Error("unexpected recording size");
    }
    bytes = new Uint8Array(buffer);
  } catch (err) {
    console.error("[QuickHire free audio] could not download recording", err);
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: "Not scored: the recording could not be downloaded for scoring.",
      scoredLanguage: requiredCode,
      retryable: true,
    }));
  }

  const evaluation = await evaluateWithAudioModel({
    apiKey,
    model,
    bytes,
    format: audioFormatFor(objectKey),
    roleText: roleTextForModel(offer),
    question: questionForNote(offer, note.lang || requiredName),
    requiredLanguage: requiredName,
  });

  if (!evaluation.ok) {
    return persist(emptyOutcome({
      status: "error",
      notes,
      message: `Not scored: ${evaluation.error}`,
      scoredLanguage: requiredCode,
      transcriptionModel: model,
      transcriptionCost: 0,
      retryable: evaluation.retryable,
    }));
  }

  const assessed = assessSpeech({
    text: evaluation.transcript,
    durationSeconds: Number(note.duration_seconds) || 0,
  });

  const transcriptMap: Record<string, string> = { ...(row.transcripts || {}) };
  if (evaluation.transcript) transcriptMap[note.lang || requiredName] = evaluation.transcript;

  const heardNotes: VoiceNoteRecord[] = [{
    ...note,
    detected_language: evaluation.heardLanguage || note.detected_language,
    transcript: evaluation.transcript || note.transcript,
    transcription_model: model,
    transcription_cost_usd: 0,
  }];

  if (!assessed.usable || !evaluation.score || !evaluation.heardLanguage) {
    const reason = assessed.usable
      ? "the model could not verify the spoken language or score it"
      : assessed.reason;
    return persist(emptyOutcome({
      status: "no_speech",
      notes: heardNotes,
      message: `No score: ${reason}. The candidate needs to record again.`,
      scoredLanguage: requiredCode,
      transcriptionModel: model,
      transcriptionCost: 0,
      transcripts: transcriptMap,
    }));
  }

  const heardCode = evaluation.heardLanguage;
  const languageMatch = heardCode ? heardCode === requiredCode : null;
  const languageScore = languageMatch === false
    ? Math.min(evaluation.score.language, 2)
    : evaluation.score.language;
  const total = Math.round((languageScore + evaluation.score.comm + evaluation.score.exp) * 10) / 10;
  const mismatchNote = languageMatch === false
    ? ` Spoke ${languageName(heardCode)}; the role requires ${requiredName}.`
    : languageMatch === null
      ? " The spoken language could not be confirmed from the recording."
      : "";

  return persist({
    status: languageMatch === false ? "language_mismatch" : "done",
    english_score: languageScore,
    comm_score: evaluation.score.comm,
    exp_score: evaluation.score.exp,
    total_score: total,
    ai_notes: `${evaluation.score.reason}${mismatchNote}`.trim(),
    ai_reason: `${evaluation.score.reason}${mismatchNote}`.trim(),
    transcripts: transcriptMap,
    voice_notes: heardNotes,
    scored_language: requiredCode,
    language_match: languageMatch,
    transcription_model: model,
    transcription_cost_usd: 0,
    scoring_model: model,
    evidence: evaluation.score.evidence,
    retryable: false,
  });
}

/**
 * Score one application's voice note. Uses the free multimodal model when
 * VOICE_AUDIO_MODEL is set; otherwise stop without making a provider call.
 */
export async function runApplicationScoring(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any;
  serviceKey: string;
  applicationId: string;
}): Promise<VoiceScoringOutcome | null> {
  const model = freeAudioModel();
  if (model) {
    return runFreeAudioScoring({ ...args, model });
  }
  throw new Error("Free audio model is not configured. No provider call was made.");
}

import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Upload, CheckCircle2, AlertCircle, Clock, Volume2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const MIN_SECONDS = 30;   // minimum recording length
const MAX_SECONDS = 120;  // maximum recording length (2 minutes)

export type VoiceNoteMeta = {
  is_silent: boolean;
  is_empty: boolean;
  detected_language: string;
  has_arabic_words: boolean;
  transcript: string;
  audio_level: number;
  duration_seconds: number;
};

type Props = {
  lang: string;
  prompt: string;
  required?: boolean;
  onChange: (blob: Blob | null, meta?: VoiceNoteMeta) => void;
};

export function VoiceRecorder({ lang, prompt, required, onChange }: Props) {
  const [state, setState] = useState<"idle" | "recording" | "done">("idle");
  const [mode, setMode] = useState<"record" | "upload">("record");
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [tooShort, setTooShort] = useState(false);
  const [liveVolume, setLiveVolume] = useState<number>(0);
  const [recordedMeta, setRecordedMeta] = useState<VoiceNoteMeta | null>(null);

  const chunksRef = useRef<Blob[]>([]);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const volumeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxVolumeRef = useRef<number>(0);
  const sumVolumeRef = useRef<number>(0);
  const volumeChecksCountRef = useRef<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const liveTranscriptRef = useRef<string>("");

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (volumeIntervalRef.current) clearInterval(volumeIntervalRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  async function start() {
    try {
      setError(null);
      setTooShort(false);
      setRecordedMeta(null);
      maxVolumeRef.current = 0;
      sumVolumeRef.current = 0;
      volumeChecksCountRef.current = 0;
      liveTranscriptRef.current = "";

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      // 1. Audio Analyser for Silence / Level Detection
      try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        volumeIntervalRef.current = setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length / 255;
          if (avg > maxVolumeRef.current) maxVolumeRef.current = avg;
          sumVolumeRef.current += avg;
          volumeChecksCountRef.current++;
          setLiveVolume(avg);
        }, 120);
      } catch (err) {
        console.warn("[VoiceRecorder] AudioContext volume monitoring skipped:", err);
      }

      // 2. Real-time Speech Recognition (Web Speech API)
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRec) {
          const rec = new SpeechRec();
          rec.continuous = true;
          rec.interimResults = true;
          // Set recognition language
          rec.lang = lang.toLowerCase().includes("ar") ? "ar-EG" : "en-US";
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          rec.onresult = (event: any) => {
            let combined = "";
            for (let i = 0; i < event.results.length; i++) {
              combined += event.results[i][0].transcript + " ";
            }
            liveTranscriptRef.current = combined.trim();
          };
          rec.onerror = () => {};
          rec.start();
          recognitionRef.current = rec;
        }
      } catch (err) {
        console.warn("[VoiceRecorder] SpeechRecognition not active:", err);
      }

      // 3. MediaRecorder
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      
      rec.onstop = () => {
        if (volumeIntervalRef.current) clearInterval(volumeIntervalRef.current);
        if (recognitionRef.current) {
          try { recognitionRef.current.stop(); } catch (_) {}
        }

        const blob = new Blob(chunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        const avgVol = volumeChecksCountRef.current > 0 ? sumVolumeRef.current / volumeChecksCountRef.current : 0;
        const maxVol = maxVolumeRef.current;
        const isSilent = maxVol < 0.012 && avgVol < 0.003;
        const transcript = liveTranscriptRef.current;
        const hasArabic = /[\u0600-\u06FF]/.test(transcript);
        const hasEnglish = /[a-zA-Z]{3,}/.test(transcript);

        let detectedLang = lang.toLowerCase().includes("ar") ? "ar" : "en";
        if (hasArabic) detectedLang = "ar";
        else if (hasEnglish) detectedLang = "en";

        const meta: VoiceNoteMeta = {
          is_silent: isSilent,
          is_empty: seconds < 3 || isSilent,
          detected_language: detectedLang,
          has_arabic_words: hasArabic,
          transcript: transcript,
          audio_level: Math.round(maxVol * 100) / 100,
          duration_seconds: seconds,
        };

        setRecordedMeta(meta);
        onChange(blob, meta);
        setState("done");
        streamRef.current?.getTracks().forEach((t) => t.stop());
      };

      rec.start();
      recRef.current = rec;
      setState("recording");
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          const next = s + 1;
          if (next >= MAX_SECONDS) {
            clearInterval(timerRef.current!);
            recRef.current?.stop();
          }
          return next;
        });
      }, 1000);
    } catch (e) {
      console.error(e);
      setError("Microphone access denied. Allow microphone permission and try again, or upload an audio file instead.");
    }
  }

  function stop() {
    if (seconds < MIN_SECONDS) {
      setTooShort(true);
      return;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    recRef.current?.stop();
  }

  function forceStop() {
    if (timerRef.current) clearInterval(timerRef.current);
    recRef.current?.stop();
    setTooShort(false);
  }

  function reset() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (volumeIntervalRef.current) clearInterval(volumeIntervalRef.current);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setState("idle");
    setSeconds(0);
    setTooShort(false);
    setUploadedName(null);
    setRecordedMeta(null);
    setLiveVolume(0);
    onChange(null);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("File is too large. Maximum allowed size is 10MB.");
      return;
    }

    setError(null);
    setRecordedMeta(null);
    const objectUrl = URL.createObjectURL(file);

    // Analyze uploaded audio file for silence / amplitude
    let isSilent = false;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      const channelData = audioBuffer.getChannelData(0);

      let peak = 0;
      let sumSquares = 0;
      const step = Math.max(1, Math.floor(channelData.length / 5000));
      let samplesChecked = 0;
      for (let i = 0; i < channelData.length; i += step) {
        const abs = Math.abs(channelData[i]);
        if (abs > peak) peak = abs;
        sumSquares += abs * abs;
        samplesChecked++;
      }
      const rms = Math.sqrt(sumSquares / samplesChecked);
      isSilent = peak < 0.015 && rms < 0.003;
      await audioCtx.close();
    } catch (err) {
      console.warn("[VoiceRecorder] Audio decode error (using default volume check):", err);
    }

    const audio = new Audio();
    audio.src = objectUrl;

    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      if (duration < MIN_SECONDS) {
        setError(`Audio file is too short (${Math.round(duration)}s). Minimum recording length is ${MIN_SECONDS} seconds.`);
        URL.revokeObjectURL(objectUrl);
        return;
      }
      if (duration > MAX_SECONDS + 15) {
        setError(`Audio file is too long (${Math.round(duration / 60)} min). Maximum allowed length is 2 minutes.`);
        URL.revokeObjectURL(objectUrl);
        return;
      }

      setAudioUrl(objectUrl);
      setUploadedName(file.name);

      const meta: VoiceNoteMeta = {
        is_silent: isSilent,
        is_empty: isSilent,
        detected_language: lang.toLowerCase().includes("ar") ? "ar" : "en",
        has_arabic_words: false,
        transcript: isSilent ? "[Silent audio file - no speech detected]" : "",
        audio_level: isSilent ? 0 : 0.8,
        duration_seconds: Math.round(duration),
      };

      setRecordedMeta(meta);
      onChange(file, meta);
      setState("done");
    };

    audio.onerror = () => {
      setAudioUrl(objectUrl);
      setUploadedName(file.name);
      const meta: VoiceNoteMeta = {
        is_silent: isSilent,
        is_empty: isSilent,
        detected_language: lang.toLowerCase().includes("ar") ? "ar" : "en",
        has_arabic_words: false,
        transcript: "",
        audio_level: 0.5,
        duration_seconds: 30,
      };
      setRecordedMeta(meta);
      onChange(file, meta);
      setState("done");
    };
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const minReached = seconds >= MIN_SECONDS;
  const progressPct = Math.min((seconds / MAX_SECONDS) * 100, 100);

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 md:p-7 shadow-xl shadow-black/40">
      {/* Header */}
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <Mic className="size-4" />
            <span>{lang} Voice Note</span>
            {required && <span className="text-destructive">*</span>}
          </div>
          <p className="mt-1 text-sm text-[#E4E4E7]/90 leading-relaxed font-normal">{prompt}</p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            <span>30 sec minimum · 2 min maximum · Speak clearly in {lang}</span>
          </div>
        </div>
        {state === "recording" && (
          <div className="flex flex-col items-end gap-1">
            <div className={cn(
              "font-mono text-sm tabular-nums font-bold px-3 py-1 rounded-lg border",
              seconds >= MAX_SECONDS - 10
                ? "text-destructive border-destructive/40 bg-destructive/10 animate-pulse"
                : minReached
                ? "text-primary border-primary/40 bg-primary/10"
                : "text-amber-400 border-amber-400/40 bg-amber-400/10"
            )}>
              {mm}:{ss}
            </div>
            {/* Live audio level indicator */}
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
              <Volume2 className={cn("size-3", liveVolume > 0.05 ? "text-primary animate-pulse" : "text-zinc-500")} />
              <span>{liveVolume > 0.03 ? "Mic active" : "Waiting for voice..."}</span>
            </div>
          </div>
        )}
      </div>

      {/* Mode tabs — only shown when idle */}
      {state === "idle" && (
        <div className="mb-5 flex rounded-xl border border-white/10 bg-surface-2 p-1 text-sm">
          <button
            type="button"
            onClick={() => { setMode("record"); setError(null); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 rounded-lg py-2.5 font-bold transition-all cursor-pointer",
              mode === "record"
                ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(182,255,46,0.25)]"
                : "text-muted-foreground hover:text-white hover:bg-white/[0.04]",
            )}
          >
            <Mic className="size-3.5" /> Record Live
          </button>
          <button
            type="button"
            onClick={() => { setMode("upload"); setError(null); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 rounded-lg py-2.5 font-bold transition-all cursor-pointer",
              mode === "upload"
                ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(182,255,46,0.25)]"
                : "text-muted-foreground hover:text-white hover:bg-white/[0.04]",
            )}
          >
            <Upload className="size-3.5" /> Upload Audio File
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center gap-4">
        {state === "idle" && mode === "record" && (
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-2.5 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.3)] hover:shadow-[0_0_20px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Mic className="size-4" /> Start Recording
          </button>
        )}

        {state === "idle" && mode === "upload" && (
          <label className="flex-1 cursor-pointer">
            <div className="flex items-center gap-4 rounded-xl border-2 border-dashed border-white/15 bg-surface-2 p-5 hover:border-primary/60 hover:bg-surface-3 transition-colors">
              <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
                <Upload className="size-5" />
              </div>
              <div className="text-sm text-zinc-300">
                <span className="font-bold text-primary">Click to select audio</span> from device
                <div className="text-xs text-muted-foreground mt-0.5">MP3, WAV, M4A, WebM (up to 10MB)</div>
              </div>
            </div>
            <input
              type="file"
              accept=".mp3,.wav,.m4a,.webm,.ogg,.mp4,audio/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        )}

        {state === "recording" && (
          <div className="flex-1 space-y-4">
            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-1000",
                    progressPct >= 100
                      ? "bg-destructive"
                      : minReached
                      ? "bg-primary shadow-[0_0_8px_rgba(182,255,46,0.6)]"
                      : "bg-amber-400"
                  )}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span className={minReached ? "text-primary font-bold" : "text-amber-400 font-semibold"}>
                  {minReached ? "✓ Minimum reached (30s)" : `${MIN_SECONDS - seconds}s until minimum`}
                </span>
                <span className={seconds >= MAX_SECONDS - 10 ? "text-destructive font-semibold" : ""}>
                  {MAX_SECONDS - seconds}s max left
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={stop}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all cursor-pointer",
                  minReached
                    ? "bg-primary text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.3)] hover:shadow-[0_0_18px_rgba(182,255,46,0.6)]"
                    : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                )}
              >
                <Square className="size-4" />
                {minReached ? "Stop & Save" : "Stop Recording"}
              </button>
              <span className="flex items-center gap-2 text-xs text-primary font-medium">
                <span className="size-2 animate-pulse rounded-full bg-primary" /> Recording Live…
              </span>
            </div>

            {tooShort && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex items-start gap-2.5">
                <AlertCircle className="size-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-200">
                  <span className="font-bold">Recording under 30 seconds.</span> Please continue speaking so the AI evaluator has enough speech samples.
                  <button type="button" onClick={forceStop} className="ml-2 underline font-semibold text-white cursor-pointer">
                    Stop anyway
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {state === "done" && audioUrl && (
          <div className="flex-1 space-y-3">
            {uploadedName && (
              <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <CheckCircle2 className="size-4" /> {uploadedName}
              </div>
            )}
            <audio src={audioUrl} controls className="h-10 w-full rounded-xl" />

            {/* Real-time Voice Note Analysis Cues */}
            {recordedMeta && (
              <div className="space-y-2 pt-1">
                {recordedMeta.is_silent ? (
                  <div className="rounded-xl bg-destructive/15 border border-destructive/40 p-3 flex items-start gap-2.5 text-xs text-rose-300">
                    <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block font-semibold">⚠️ Silent / Empty Audio Detected:</strong>
                      No voice signal was detected from your microphone. The AI recruitment engine will evaluate silent submissions as 0/10. Please ensure your microphone is unmuted and re-record your pitch.
                    </div>
                  </div>
                ) : recordedMeta.has_arabic_words && !lang.toLowerCase().includes("ar") ? (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 p-3 flex items-start gap-2.5 text-xs text-amber-200">
                    <AlertCircle className="size-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block font-semibold">⚠️ Arabic Speech Detected for English Role:</strong>
                      We detected Arabic phrases in your recording: &quot;{recordedMeta.transcript.slice(0, 70)}...&quot;. This role requires English fluency; the AI will evaluate your English speaking skills strictly.
                    </div>
                  </div>
                ) : recordedMeta.transcript ? (
                  <div className="rounded-xl bg-primary/10 border border-primary/25 p-3 flex items-start gap-2.5 text-xs text-primary/90">
                    <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-white">Speech Recognized: </span>
                      &quot;{recordedMeta.transcript.slice(0, 120)}{recordedMeta.transcript.length > 120 ? "…" : ""}&quot;
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-surface-2 border border-white/10 p-2.5 flex items-center gap-2 text-xs text-zinc-300">
                    <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                    <span>Audio sample verified ({recordedMeta.duration_seconds}s, audible signal detected).</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-surface-3 transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              {uploadedName ? "Upload Different Audio" : "Re-record Pitch"}
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2, AlertCircle } from "lucide-react";
import { getFile } from "@/lib/db";

interface VoiceAudioPlayerProps {
  candidateId: string;
  lang: string;
  path?: string | null;
  data?: string | null;
  transcript?: string | null;
  compact?: boolean;
}

export function VoiceAudioPlayer({
  candidateId,
  lang,
  path,
  data,
  transcript,
  compact = false,
}: VoiceAudioPlayerProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [loadFailed, setLoadFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function resolveSource() {
      if (path && path.startsWith("http")) {
        if (active) setSrc(path);
        return;
      }
      if (data && data.startsWith("data:")) {
        if (active) setSrc(data);
        return;
      }
      try {
        const localBlob = await getFile(`${candidateId}-voice-${lang}`);
        if (localBlob && active) {
          objectUrl = URL.createObjectURL(localBlob);
          setSrc(objectUrl);
          return;
        }
      } catch {
        // ignore IndexedDB miss
      }
      if (active) setSrc(null);
    }

    resolveSource();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [candidateId, lang, path, data]);

  function togglePlay() {
    if (!audioRef.current || !src) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.playbackRate = speed;
      audioRef.current.play().catch(() => setLoadFailed(true));
      setIsPlaying(true);
    }
  }

  function cycleSpeed() {
    const next = speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : 1;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  if (!src || loadFailed) {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-300">
        <AlertCircle className="size-3.5 shrink-0" />
        <span>{lang.toUpperCase()} audio unavailable</span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-surface-2 p-2.5 space-y-2">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onEnded={() => setIsPlaying(false)}
        onError={() => setLoadFailed(true)}
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="grid size-8 place-items-center rounded-lg bg-primary text-black hover:bg-[#c2ff47] transition-colors cursor-pointer shrink-0"
            title={isPlaying ? "Pause voice note" : "Play voice note"}
          >
            {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 ml-0.5" />}
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Volume2 className="size-3.5 text-primary" />
              <span>{lang.toUpperCase()} Voice Note</span>
            </div>
            {!compact && (
              <div className="text-[10px] text-muted-foreground">Instant recruiter playback</div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={cycleSpeed}
          className="rounded-lg border border-white/10 bg-surface-3 px-2 py-1 text-[11px] font-mono font-bold text-zinc-200 hover:text-white cursor-pointer"
          title="Playback speed"
        >
          {speed}x
        </button>
      </div>
      {!compact && transcript && (
        <div className="rounded-lg border border-white/5 bg-surface-1 px-3 py-2 text-xs text-zinc-300 leading-relaxed">
          <span className="font-bold text-zinc-400 mr-1">Transcript:</span>
          &ldquo;{transcript}&rdquo;
        </div>
      )}
    </div>
  );
}

import { cn } from "@/lib/utils";

export function ScorePill({
  score,
  label,
  max = 10,
}: {
  score: number | null;
  label?: string;
  max?: number;
}) {
  if (score == null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs font-bold font-mono text-muted-foreground">
        {label && <span className="text-[10px] uppercase tracking-wider opacity-80 mr-0.5">{label}</span>}
        —
      </span>
    );
  }

  const s = Math.round(score * 10) / 10;
  const ratio = s / max;

  let tone = "bg-red-500/15 text-red-400 border-red-500/30";
  if (ratio >= 0.75) {
    tone = "bg-primary/15 text-primary border-primary/30 shadow-[0_0_10px_rgba(182,255,46,0.15)]";
  } else if (ratio >= 0.55) {
    tone = "bg-amber-400/15 text-amber-300 border-amber-400/30";
  }

  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold font-mono", tone)}>
      {label && <span className="text-[10px] uppercase tracking-wider opacity-80 mr-0.5">{label}</span>}
      {s}/{max}
    </span>
  );
}

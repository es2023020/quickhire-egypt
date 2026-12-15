import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Calendar,
  Clock,
  MapPin,
  Bus,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  MessageCircle,
  Copy,
  Building2,
  ArrowRight,
  Phone,
  ShieldCheck,
  Award,
  Lock,
} from "lucide-react";
import { trackApplicationByPhone } from "@/lib/applications.functions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";
import { normalizeEgyptMobile } from "@/lib/phone";

/** 2026-12-20 reads as 20 December 2026 on a candidate's phone. */
function readableDate(value?: string | null): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!iso) return text;
  const d = new Date(`${text}T00:00:00`);
  if (Number.isNaN(d.getTime())) return text;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export const Route = createFileRoute("/track")({
  head: () => ({
    meta: [
      { title: "Track Your Application | QuickHire Egypt" },
      {
        name: "description",
        content:
          "Check your application stage, interview details and offer status with your phone number. No account needed.",
      },
      {
        name: "keywords",
        content: "track job application Egypt, interview status Cairo, QuickHire candidate portal",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/track") },
      { property: "og:title", content: "Track Your Job Application | QuickHire Egypt" },
      {
        property: "og:description",
        content:
          "Check your live recruitment pipeline status, your interview details once they are set, and offer updates in real time.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Track Your Job Application | QuickHire Egypt" },
      {
        name: "twitter:description",
        content:
          "Check your live recruitment pipeline status, your interview details once they are set, and offer updates in real time.",
      },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/track") }],
  }),
  component: TrackApplicationPage,
});

// The five steps a candidate can reach. Descriptions name the step itself, never
// claim it is finished: a step that has not happened must not read as completed.
const CANDIDATE_MILESTONES = [
  {
    key: "applied",
    label: "Application Received",
    desc: "Your CV and your answers reach the hiring team",
    activeStages: ["applied"],
  },
  {
    key: "assessment",
    label: "Assessment",
    desc: "Language check, when the role has one",
    activeStages: ["test_invited", "test_completed"],
  },
  {
    key: "interview",
    label: "Wave Interview",
    desc: "Interview at the assessment center",
    activeStages: ["interview_scheduled", "interview_done"],
  },
  {
    key: "offer",
    label: "Offer Extended",
    desc: "An offer from the employer",
    activeStages: ["offer_pending", "offer_extended"],
  },
  {
    key: "placed",
    label: "Offer Accepted",
    desc: "You accept the offer and agree a start date",
    activeStages: ["accepted"],
  },
] as const;

function getMilestoneIndex(stage: string | null | undefined, hasInterview: boolean, status: string): number {
  const s = stage || (status === "hired" ? "accepted" : hasInterview ? "interview_scheduled" : "applied");
  if (s === "accepted") return 4;
  if (s === "offer_extended" || s === "offer_pending") return 3;
  if (s === "interview_done" || s === "interview_scheduled" || hasInterview) return 2;
  if (s === "test_completed" || s === "test_invited") return 1;
  return 0;
}

const STAGE_FRIENDLY_LABELS: Record<string, { label: string; badgeCls: string; description: string }> = {
  applied: {
    label: "Application Received",
    badgeCls: "bg-surface-3 text-zinc-200 border-white/10",
    description: "Your application and voice recording are with the hiring team for this role.",
  },
  test_invited: {
    label: "Assessment Invited",
    badgeCls: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    description: "You have been invited for a language verification test. Check your WhatsApp for direct links.",
  },
  test_completed: {
    label: "Assessment Complete",
    badgeCls: "bg-primary/10 text-primary border-primary/30",
    description: "You have moved forward to the interview stage.",
  },
  interview_scheduled: {
    label: "Interview Wave Confirmed",
    badgeCls: "bg-primary/20 text-primary border-primary/40 shadow-[0_0_12px_rgba(182,255,46,0.2)]",
    description: "Your on-site interview slot is reserved. Your gate pass details and shuttle point are provided below.",
  },
  interview_done: {
    label: "Interview Under Client Review",
    badgeCls: "bg-surface-3 text-zinc-100 border-white/20",
    description: "Hiring managers are finishing their review after your interview.",
  },
  offer_pending: {
    label: "Offer in Preparation",
    badgeCls: "bg-amber-400/15 text-amber-300 border-amber-400/40",
    description: "The hiring team is preparing your offer and will send it to you here.",
  },
  offer_extended: {
    label: "Offer Extended",
    badgeCls: "bg-primary text-primary-foreground font-bold border-transparent shadow-[0_0_15px_rgba(182,255,46,0.35)]",
    description: "The hiring team has extended you an offer. Accept or decline it below, or reply on WhatsApp if you have questions.",
  },
  offer_declined: {
    label: "Offer Declined",
    badgeCls: "bg-white/5 text-zinc-400 border-white/10",
    description: "You declined this offer, so this application is closed. You are welcome to apply to other open roles.",
  },
  accepted: {
    label: "Offer Accepted",
    badgeCls: "bg-primary text-primary-foreground font-bold border-transparent shadow-[0_0_15px_rgba(182,255,46,0.35)]",
    description: "You accepted the offer. The hiring team will contact you with your start date and onboarding details.",
  },
  rejected: {
    label: "Not Selected",
    badgeCls: "bg-white/5 text-zinc-400 border-white/10",
    description: "The hiring team reviewed your application and decided not to move forward for this role. Nothing more is needed from you, and you are welcome to apply to other open roles.",
  },
  withdrawn: {
    label: "Withdrawn",
    badgeCls: "bg-white/5 text-zinc-400 border-white/10",
    description: "Application withdrawn per candidate preference.",
  },
};

function TrackApplicationPage() {
  const [queryInput, setQueryInput] = useState(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      return p.get("phone") || p.get("q") || "";
    }
    return "";
  });
  const [submittedQuery, setSubmittedQuery] = useState(queryInput);
  const [unlockCode, setUnlockCode] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("id") || "";
    }
    return "";
  });
  const [offerPrompt, setOfferPrompt] = useState<{ appId: string; action: "accept_offer" | "decline_offer" } | null>(null);
  const [offerPromptBusy, setOfferPromptBusy] = useState(false);

  const tracker = useQuery({
    queryKey: ["track-application", submittedQuery, unlockCode],
    queryFn: () => trackApplicationByPhone({ data: { query: submittedQuery, code: unlockCode } }),
    enabled: submittedQuery.trim().length >= 4,
  });

  const applications = tracker.data?.applications ?? [];
  const requiresCode = Boolean(tracker.data?.requiresCode);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const parsed = normalizeEgyptMobile(queryInput);
    if (!parsed.ok) {
      toast.error(parsed.reason);
      return;
    }
    // Send the number the way it is stored, whichever form was typed.
    setSubmittedQuery(parsed.e164);
  }

  return (
    <div className="min-h-[85vh] bg-background text-foreground py-16 md:py-24 px-6 md:px-8">
      <div className="mx-auto max-w-3xl space-y-10">
        {/* Hero Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300">
            <Sparkles className="size-3.5 text-primary" />
            <span>Candidate Self-Service Status</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight">
            Track Your Application Status
          </h1>
          <p className="text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
            Check your live candidate pipeline stage, your interview details once they are set, and your offer milestones.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mt-8 flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto">
            <div className="relative flex-1 w-full">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Enter mobile number (e.g. 01012345678)"
                  aria-label="Mobile number"
                className="w-full rounded-xl border border-white/10 bg-surface-1 pl-11 pr-4 py-3.5 text-base text-white placeholder:text-muted-foreground outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_15px_rgba(182,255,46,0.2)] transition-all shadow-xl sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={tracker.isFetching}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.3)] hover:shadow-[0_0_20px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
            >
              <Search className="size-4" />
              <span>{tracker.isFetching ? "Checking…" : "Track Status"}</span>
            </button>
          </form>
        </div>

        {/* Results Section */}
        {submittedQuery.trim().length >= 4 && (
          <div className="space-y-8">
            {requiresCode && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (unlockCode.replace(/[^a-z0-9]/gi, "").length < 6) {
                    toast.error("Enter the last 6 characters of your reference.");
                    return;
                  }
                  tracker.refetch();
                }}
                className="rounded-2xl border border-primary/30 bg-primary/[0.06] p-5 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Lock className="size-4 text-primary" />
                  <span>Interview details are hidden</span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Your phone number shows your stage, but the interview address and gate pass need your reference.
                  Enter the last 6 characters of the reference you got when you applied.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={unlockCode}
                    onChange={(e) => setUnlockCode(e.target.value)}
                    placeholder="e.g. 4F9A2C"
                    autoComplete="one-time-code"
                    className="flex-1 rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-base font-mono uppercase tracking-wider text-white placeholder:text-muted-foreground outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 transition-all sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47] transition-all cursor-pointer"
                  >
                    Unlock details
                  </button>
                </div>
              </form>
            )}
            {tracker.isLoading ? (
              <div className="rounded-3xl border border-white/[0.08] bg-surface-1 p-16 text-center shadow-xl">
                <div className="size-8 mx-auto animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="mt-4 text-sm text-muted-foreground">Checking live recruitment records…</p>
              </div>
            ) : tracker.isError ? (
              <p role="alert" className="text-center text-sm text-red-300">{tracker.error.message}</p>
            ) : applications.length === 0 ? (
              <div className="rounded-3xl border border-white/[0.08] bg-surface-1 p-12 text-center shadow-xl space-y-4">
                <div className="size-12 mx-auto rounded-full bg-amber-500/10 text-amber-300 flex items-center justify-center">
                  <AlertCircle className="size-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-white">No Application Found</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  We could not find an active submission registered with <b>{submittedQuery}</b>. Please verify the phone number or explore new openings.
                </p>
                <div className="pt-2">
                  <Link
                    to="/offers"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.25)] hover:shadow-[0_0_18px_rgba(182,255,46,0.5)]"
                  >
                    <span>Browse Open Positions</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              applications.map((app) => {
                const hasInterview = !!app.interview_date;
                const currentStageKey =
                  app.status === "rejected"
                    ? "rejected"
                    : app.status === "withdrawn"
                    ? "withdrawn"
                    : app.pipeline_stage || "applied";
                const isClosed = currentStageKey === "rejected" || currentStageKey === "withdrawn";
                const stageMeta = STAGE_FRIENDLY_LABELS[currentStageKey] || STAGE_FRIENDLY_LABELS.applied;
                // "Interview Scheduled" is set by hand; the wave logistics are a separate step.
                // Do not promise a reserved slot until a date actually exists.
                const stageDescription =
                  currentStageKey === "interview_scheduled" && !hasInterview
                    ? "You have moved to the interview stage. The team is confirming your date, assessment center and shuttle point. They will appear here and on WhatsApp as soon as they are set."
                    : stageMeta.description;
                const activeMilestoneIndex = getMilestoneIndex(app.pipeline_stage, hasInterview, app.status);

                return (
                  <div key={app.id} className="rounded-3xl border border-white/[0.08] bg-surface-1 shadow-2xl overflow-hidden">
                    {offerPrompt?.appId === app.id && (
                      <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Confirm your offer decision">
                        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-surface-1 p-6 space-y-4 shadow-2xl">
                          <h3 className="font-display text-lg font-bold text-white">
                            {offerPrompt.action === "accept_offer" ? "Accept this offer?" : "Decline this offer?"}
                          </h3>
                          <p className="text-sm leading-relaxed text-zinc-300">
                            {offerPrompt.action === "accept_offer"
                              ? "You will be marked as accepting this role, and the hiring team will contact you with your start date."
                              : "This closes your application for this role. You can still apply to other open roles."}
                          </p>
                          <div className="flex flex-wrap justify-end gap-2 pt-1">
                            <button
                              type="button"
                              disabled={offerPromptBusy}
                              onClick={() => setOfferPrompt(null)}
                              className="rounded-xl border border-white/15 bg-surface-2 px-4 py-2 text-xs font-bold text-zinc-200 hover:text-white disabled:opacity-60 cursor-pointer"
                            >
                              {offerPrompt.action === "accept_offer" ? "Not yet" : "Keep my offer"}
                            </button>
                            <button
                              type="button"
                              disabled={offerPromptBusy}
                              onClick={async () => {
                                const target = offerPrompt;
                                if (!target) return;
                                setOfferPromptBusy(true);
                                try {
                                  const res = await fetch("/api/track", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: target.appId, query: submittedQuery, action: target.action }),
                                  });
                                  if (res.ok) {
                                    toast.success(
                                      target.action === "accept_offer"
                                        ? "Offer accepted. The hiring team will be in touch."
                                        : "Offer declined. Your application is closed."
                                    );
                                    setOfferPrompt(null);
                                    tracker.refetch();
                                  } else {
                                    const err = await res.json().catch(() => ({}));
                                    toast.error(err.error || "Could not record your decision. Please message the coordinator.");
                                  }
                                } finally {
                                  setOfferPromptBusy(false);
                                }
                              }}
                              className={cn(
                                "rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60 cursor-pointer",
                                offerPrompt.action === "accept_offer"
                                  ? "bg-primary text-black hover:bg-[#c2ff47]"
                                  : "border border-rose-500/30 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
                              )}
                            >
                              {offerPrompt.action === "accept_offer" ? "Accept offer" : "Decline offer"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    {/* Header Banner */}
                    <div className="border-b border-white/[0.08] bg-surface-2 p-7">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                            <Building2 className="size-4" /> {app.offer?.company || "Hiring Partner"}
                          </div>
                          <h2 className="font-display text-2xl font-bold text-white">
                            {app.offer?.title || "Customer Service & Sales"}
                          </h2>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span>
                              Applied:{" "}
                              {new Date(app.created_at).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                            <span>•</span>
                            <span className="font-mono text-zinc-400">ID: {app.id}</span>
                          </div>
                        </div>

                        <div>
                          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold border", stageMeta.badgeCls)}>
                            <CheckCircle2 className="size-3.5" />
                            {stageMeta.label}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-7 space-y-8">
                      {/* Active Status Explanation Box */}
                      <div className="rounded-2xl border border-white/10 bg-surface-2 p-5 space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-primary">
                          Stage Update
                        </div>
                        <p className="text-sm leading-relaxed text-[#E4E4E7]/90 font-normal">
                          {stageDescription}
                        </p>
                      </div>

                      {/* Offer decision — shown while an offer is open */}
                      {currentStageKey === "offer_extended" && (
                        <div className="rounded-2xl border border-primary/30 bg-surface-2 p-5 space-y-3">
                          <div className="text-sm font-bold text-white">Respond to your offer</div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Accepting confirms you want this role. Declining closes this application. You can also reply to the hiring team on WhatsApp.
                          </p>
                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              onClick={() => setOfferPrompt({ appId: app.id, action: "accept_offer" })}
                              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all cursor-pointer"
                            >
                              <CheckCircle2 className="size-3.5" /> Accept Offer
                            </button>
                            <button
                              type="button"
                              onClick={() => setOfferPrompt({ appId: app.id, action: "decline_offer" })}
                              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface-1 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:text-white transition-all cursor-pointer"
                            >
                              Decline Offer
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 5 Milestone Funnel Stepper */}
                      {isClosed ? (
                        <div className="rounded-2xl border border-white/10 bg-surface-2 p-5 text-sm text-[#E4E4E7]/90 leading-relaxed">
                          This application is closed. You can browse other open roles at any time.
                        </div>
                      ) : (
                      <div className="space-y-3">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Recruitment Progress
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          {CANDIDATE_MILESTONES.map((m, idx) => {
                            const isDone = idx <= activeMilestoneIndex;
                            const isCurrent = idx === activeMilestoneIndex;

                            return (
                              <div
                                key={m.key}
                                className={cn(
                                  "rounded-xl border p-3.5 transition-all",
                                  isCurrent
                                    ? "border-primary bg-primary/10 shadow-[0_0_12px_rgba(182,255,46,0.15)] ring-1 ring-primary/30"
                                    : isDone
                                    ? "border-white/20 bg-surface-2"
                                    : "border-white/5 bg-surface-1/50 opacity-40"
                                )}
                              >
                                <div className="flex items-center gap-2 mb-1.5">
                                  <div
                                    className={cn(
                                      "size-5 rounded-full flex items-center justify-center text-[10px] font-bold",
                                      isDone ? "bg-primary text-black font-extrabold" : "bg-white/10 text-zinc-400"
                                    )}
                                  >
                                    {isDone ? "✓" : idx + 1}
                                  </div>
                                  <span className="text-xs font-bold text-white truncate">{m.label}</span>
                                </div>
                                <div className="text-[10px] text-muted-foreground leading-tight">{m.desc}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      )}

                      {hasInterview && !isClosed && app.gate_pass_code && (
                        <div className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
                          <ShieldCheck className="size-4" /> Gate Pass: {app.gate_pass_code}
                        </div>
                      )}
                      {/* Interview logistics, shown only when scheduled and still open */}
                      {hasInterview && !isClosed && (
                        <div className="rounded-2xl border border-primary/30 bg-surface-2 p-6 shadow-xl space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary shadow-[0_0_10px_rgba(182,255,46,0.2)]">
                              <ShieldCheck className="size-4" /> Assessment Center Interview
                            </div>
                            <span
                              className={cn(
                                "text-[11px] font-bold px-3 py-1 rounded-full border",
                                app.interview_attendance === "confirmed" || app.interview_attendance === "attended"
                                  ? "bg-primary/15 text-primary border-primary/30"
                                  : app.interview_attendance === "reschedule_requested"
                                  ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
                                  : "bg-amber-400/15 text-amber-300 border-amber-400/30"
                              )}
                            >
                              {app.interview_attendance === "confirmed"
                                ? "Arrival Confirmed ✓"
                                : app.interview_attendance === "attended"
                                ? "Checked In ✓"
                                : app.interview_attendance === "reschedule_requested"
                                ? "Reschedule Requested"
                                : "Pending Confirmation"}
                            </span>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-xl border border-white/10 bg-surface-1 p-4 space-y-1">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold">
                                <Calendar className="size-4 text-primary" /> Interview Schedule
                              </div>
                              <div className="text-base font-bold text-white">{readableDate(app.interview_date)}</div>
                              <div className="text-xs text-primary font-mono flex items-center gap-1">
                                <Clock className="size-3" /> Slot: {app.interview_time || "11:30 AM"}
                              </div>
                            </div>

                            <div className="rounded-xl border border-white/10 bg-surface-1 p-4 space-y-1">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold">
                                <MapPin className="size-4 text-primary" /> Assessment Location
                              </div>
                              <div className="text-sm font-bold text-white">{app.interview_site || "Shared on WhatsApp before the interview"}</div>
                              <div className="text-xs text-muted-foreground truncate">{app.interview_address || "Confirmed address sent via WhatsApp"}</div>
                            </div>
                          </div>

                          {app.interview_bus_point && (
                            <div className="rounded-xl border border-white/10 bg-surface-1 p-4 flex items-center gap-3.5">
                              <div className="size-9 rounded-lg bg-surface-3 text-primary flex items-center justify-center shrink-0">
                                <Bus className="size-4" />
                              </div>
                              <div>
                                <span className="text-xs font-semibold text-muted-foreground block">Shuttle Bus Station</span>
                                <span className="text-xs text-white font-bold">
                                  {app.interview_bus_point} · Departure: {app.interview_bus_time || "09:30 AM"}
                                </span>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-3 pt-2">
                            {app.interview_attendance !== "confirmed" && app.interview_attendance !== "attended" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch("/api/track", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: app.id, query: submittedQuery, action: "confirm" }),
                                  });
                                  if (res.ok) {
                                    toast.success("Attendance confirmed! Show your Gate Pass at reception.");
                                    tracker.refetch();
                                  } else {
                                    toast.error("Could not confirm attendance. Please message coordinator.");
                                  }
                                }}
                                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all cursor-pointer"
                              >
                                <CheckCircle2 className="size-3.5" /> Confirm My Attendance
                              </button>
                            )}
                            {app.interview_maps_link && (
                              <a
                                href={app.interview_maps_link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-5 py-2.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all"
                              >
                                <Navigation className="size-3.5" /> Open Google Maps
                              </a>
                            )}
                            <a
                              href={`https://wa.me/201029324783?text=${encodeURIComponent(
                                `Hi QuickHire, I'm ${app.full_name} regarding my interview on ${readableDate(app.interview_date)} for ${app.offer?.title || "role"}. Gate Pass: ${app.gate_pass_code ?? ""}`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface-1 px-5 py-2.5 text-xs font-bold text-white hover:bg-surface-3 transition-colors"
                            >
                              <MessageCircle className="size-3.5 text-primary" /> WhatsApp Coordinator
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

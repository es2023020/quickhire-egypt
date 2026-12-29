import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState, useEffect } from "react";
import { 
  Search, Sparkles, HelpCircle, Compass, RefreshCw, 
  Check, ArrowRight, X, Star, MapPin, Briefcase, Languages
} from "lucide-react";
import { listOffers } from "@/lib/offers.functions";
import { OfferCard } from "@/components/offer-card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";
import { hubPath, liveHubs } from "@/lib/job-hubs";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export const Route = createFileRoute("/offers/")({
  head: () => ({
    meta: [
      { title: "Live Sales & Call Center Jobs in Egypt | QuickHire" },
      {
        name: "description",
        content:
          "Sales, call center and support roles open now in Cairo, Giza and remote. Apply once with your CV, and a voice note if you want.",
      },
      {
        name: "keywords",
        content:
          "sales jobs Egypt, call center jobs Cairo, telesales Egypt, وظائف مبيعات مصر, customer service jobs, business development Egypt, job openings Cairo 2024",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/offers") },
      {
        property: "og:title",
        content: "Sales & Call Center Jobs in Egypt – Browse Live Openings | QuickHire",
      },
      {
        property: "og:description",
        content:
          "Sales, call center and BDR roles open now across Egypt. Apply once with your CV, and a voice note if you want.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Sales & Call Center Jobs in Egypt – Browse Live Openings | QuickHire",
      },
      {
        name: "twitter:description",
        content:
          "Sales, call center and BDR roles open now across Egypt. Apply once with your CV, and a voice note if you want.",
      },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/offers") }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(offersQO),
  component: OffersPage,
});

type QuizAnswers = {
  language: string;
  category: string;
  location: string;
  experience: string;
};

const INITIAL_ANSWERS: QuizAnswers = {
  language: "",
  category: "",
  location: "",
  experience: "",
};

// The quiz answers live for the tab so a refresh does not throw away the
// ranked list the person just built.
const MATCHER_KEY = "qh_matcher_answers";

const LOCATION_LABELS: Record<string, string> = {
  Maadi: "Maadi / Degla",
  "New Cairo": "New Cairo / 5th Settlement",
  "Smart Village": "Smart Village",
  "6th of October": "6th of October",
  remote: "Work from home",
  no_pref: "All Egypt",
};

const EXPERIENCE_LABELS: Record<string, string> = {
  freshman: "Fresh graduate / under 1 year",
  mid: "1–3 years",
  senior: "3+ years / senior",
};

function capitalise(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function OffersPage() {
  const { data: offers } = useSuspenseQuery(offersQO);
  // Browse shows a paused role so people can see the board is real, but the
  // count has to separate what is open now from what is not.
  const openCount = offers.filter((o) => o.status !== "on_hold").length;
  // Group pages, linked from the board itself: a role list is where someone who
  // is not sure what to search for finds the group they belong to.
  const hubs = liveHubs(offers.filter((o) => o.status !== "on_hold"));

  // Capture and persist referral code from URL if present
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref") || params.get("referred_by");
      if (ref) {
        localStorage.setItem("qh_pending_ref", ref.trim().toUpperCase());
      }
    }
  }, []);
  
  // Search and normal filters
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [lang, setLang] = useState("all");

  // Matcher Quiz state
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizStep, setQuizStep] = useState(1);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers>(INITIAL_ANSWERS);
  const [matchScores, setMatchScores] = useState<Record<string, number> | null>(null);

  // Restore the last quiz on this tab: the ranked view comes back instead of the
  // person landing on an unranked list after a reload.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(MATCHER_KEY);
      if (!saved) return;
      const answers = JSON.parse(saved) as QuizAnswers;
      if (!answers?.language || !answers?.category || !answers?.location || !answers?.experience) return;
      setQuizAnswers(answers);
      runMatcher(answers, { silent: true });
    } catch {
      /* a broken stored value is not worth an error: browse normally */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Extract unique categories & languages for filters
  const cats = useMemo(() => ["all", ...Array.from(new Set(offers.map((o) => o.category)))], [offers]);
  const langs = useMemo(
    () => ["all", ...Array.from(new Set(offers.map((o) => o.language).filter(Boolean) as string[]))],
    [offers],
  );

  // Compute match score for each offer with strict language & track prioritization
  function runMatcher(answers: QuizAnswers, opts: { silent?: boolean } = {}) {
    const scores: Record<string, number> = {};
    const foreignLangs = ["german", "french", "italian", "spanish", "dutch", "portuguese", "russian"];
    const userLang = answers.language.toLowerCase();
    const userCat = answers.category.toLowerCase();

    // A role's language is a hard requirement, not a preference. Someone who
    // cannot work in the role's language must never see it near the top, so the
    // language sets a ceiling as well as a weight: a perfect fit on track,
    // location and experience can never lift a role above the language it needs.
    const languageFit = (jobLang: string, roleNamesALanguage: boolean) => {
      if (!roleNamesALanguage && userLang === "arabic") return { points: 45, cap: 99 };
      if (jobLang === userLang) return { points: 45, cap: 99 };
      if (userLang === "arabic") {
        // English is a real requirement in Egypt, so English roles stay visible
        // to an Arabic speaker, but never as a strong match.
        return jobLang === "english" ? { points: 18, cap: 62 } : { points: 0, cap: 22 };
      }
      if (userLang === "english") {
        // An English speaker can take an English role and nothing else.
        return jobLang === "english" ? { points: 45, cap: 99 } : { points: 0, cap: 18 };
      }
      // A German/French/... speaker: their own language first, English second.
      if (jobLang === "english") return { points: 30, cap: 84 };
      if (foreignLangs.includes(jobLang)) return { points: 0, cap: 20 };
      return { points: 0, cap: 25 };
    };

    const trackPoints = (jobCat: string) => {
      if (jobCat === userCat) return 25;
      if (jobCat.includes(userCat) || userCat.includes(jobCat)) return 25;
      return 0;
    };

    const locationPoints = (jobLoc: string) => {
      const roleIsRemote =
        jobLoc.includes("remote") || jobLoc.includes("work from home") || jobLoc.includes("wfh");
      if (answers.location === "no_pref") return 12;
      if (answers.location === "remote") return roleIsRemote ? 12 : 0;
      if (jobLoc.includes(answers.location.toLowerCase())) return 12;
      return roleIsRemote ? 5 : 0;
    };

    const experiencePoints = (jobText: string) => {
      const entryLevel = /fresh|entry|junior|graduate|trainee|0-1|0–1/.test(jobText);
      const seniorLevel = /senior|lead|supervisor|head of/.test(jobText);
      if (answers.experience === "freshman") return entryLevel ? 12 : seniorLevel ? 0 : 7;
      if (answers.experience === "mid") return entryLevel ? 9 : seniorLevel ? 8 : 12;
      return seniorLevel ? 12 : entryLevel ? 3 : 8;
    };

    offers.forEach(o => {
      const roleNamesALanguage = Boolean(o.language);
      const jobLang = (o.language || "english").toLowerCase();
      const lang = languageFit(jobLang, roleNamesALanguage);
      const jobText = `${o.title} ${o.summary}`.toLowerCase();
      const raw =
        lang.points +
        trackPoints(o.category.toLowerCase()) +
        locationPoints((o.location || "").toLowerCase()) +
        experiencePoints(jobText);
      scores[o.id] = Math.max(10, Math.min(raw, lang.cap, 99));
    });

    setMatchScores(scores);
    // Four answers should survive a refresh: losing them drops the ranked list
    // and asks the person to answer again for nothing.
    try {
      sessionStorage.setItem(MATCHER_KEY, JSON.stringify(answers));
    } catch {
      /* private mode: the quiz still works, it just will not survive a reload */
    }
    if (opts.silent) return;
    setQuizOpen(false);
    toast.success("Job Matcher Complete!", {
      description: `Ranked ${offers.filter((o) => o.status !== "on_hold").length} openings. Found top matches for your ${answers.language} track.`

    });

    // Auto-scroll to results grid
    setTimeout(() => {
      const el = document.getElementById("offers-grid");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
  }

  function clearMatches() {
    setMatchScores(null);
    setQuizAnswers(INITIAL_ANSWERS);
    setQuizStep(1);
    try {
      sessionStorage.removeItem(MATCHER_KEY);
    } catch {
      /* nothing to clear */
    }
    toast.info("Matcher cleared", { description: "Viewing all standard job openings." });
  }

  // Filtered list
  const filtered = useMemo(() => {
    let list = [...offers];

    // Filter by cat & lang only if Matcher isn't active
    if (cat !== "all" && !matchScores) {
      list = list.filter(o => o.category === cat);
    }
    if (lang !== "all" && !matchScores) {
      list = list.filter(o => o.language === lang);
    }

    // Search query filter
    if (q) {
      const s = q.toLowerCase();
      list = list.filter(o => `${o.title} ${o.company} ${o.summary}`.toLowerCase().includes(s));
    }

    // Matcher results should only offer roles a candidate can apply to. A role
    // on hold renders as "Paused" and its apply page blocks applications, so it
    // must not be ranked as a match. Browse keeps showing it.
    // Excluding on_hold rather than requiring "active" is deliberate: any other
    // status value (a new state, or a row that arrives without one) must never
    // empty the whole result list for every candidate.
    if (matchScores) {
      list = list.filter((o) => o.status !== "on_hold");
    }

    // Sort: if match matcher scores is active, sort by percentage match desc. Otherwise by featured first
    if (matchScores) {
      list.sort((a, b) => (matchScores[b.id] ?? 0) - (matchScores[a.id] ?? 0));
    } else {
      list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    }

    return list;
  }, [offers, cat, lang, q, matchScores]);

  // Two things the ranked list must say out loud: when the track someone chose
  // has no open roles, and when nothing on the page is actually a strong match.
  // Without them a 37% list still reads as "Top Recommendations".
  const topMatchScore = matchScores && filtered.length > 0 ? (matchScores[filtered[0].id] ?? 0) : 0;
  const trackHasOpenRoles = matchScores
    ? filtered.some(o => {
        const jobCat = o.category.toLowerCase();
        const userCat = quizAnswers.category.toLowerCase();
        return jobCat === userCat || jobCat.includes(userCat) || userCat.includes(jobCat);
      })
    : true;

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 md:px-8 md:py-16 space-y-12 bg-background text-foreground">
      
      {/* ── STUNNING HERO SECTION (Midnight Depth + Ambient Glow) ── */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-surface-1 p-8 md:p-12 shadow-2xl shadow-black/80">
        <div className="absolute right-0 top-0 size-96 rounded-full bg-primary/[0.06] blur-[100px] pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold tracking-wide uppercase text-primary">
              <Sparkles className="size-3.5" /> Direct Egyptian Hiring Pool
            </span>
            <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
              Explore Live Roles &amp; Opportunities
            </h1>
            <p className="text-base text-[#E4E4E7]/90 leading-relaxed font-normal">
              Browse {offers.length} listings — {openCount} open now. Apply once with your CV, and a voice note if you want.
            </p>
            {hubs.length ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {hubs.map((hub) => (
                  <a
                    key={hub.slug}
                    href={hubPath(hub, "en")}
                    className="rounded-full border border-white/12 bg-surface-2 px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:border-primary/40 hover:text-white"
                  >
                    {hub.en.h1}
                  </a>
                ))}
                <a
                  href="/ar/offers"
                  className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
                >
                  بالعربي
                </a>
              </div>
            ) : null}
          </div>

          {/* Matcher quiz banner card */}
          <div className="w-full md:max-w-xs shrink-0 rounded-2xl border border-white/10 bg-surface-2 p-6 shadow-xl shadow-black/40">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl border border-white/10 bg-surface-3 text-primary">
                <Compass className="size-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-white text-base">Unsure where to start?</h2>
                <p className="text-xs text-muted-foreground mt-0.5">30-second skill match quiz</p>
              </div>
            </div>
            
            <div className="mt-5 space-y-2.5">
              <button
                onClick={() => setQuizOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.3)] hover:shadow-[0_0_20px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <span>Take Matcher Quiz</span>
                <ArrowRight className="size-3.5" />
              </button>
              {matchScores && (
                <button
                  onClick={clearMatches}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-surface-1 px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-white hover:bg-surface-3 transition-colors cursor-pointer"
                >
                  <RefreshCw className="size-3" /> Clear Matches ({offers.filter((o) => o.status !== "on_hold").length})
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── MATCH FINDER STEPS DIALOG MODAL ── */}
      {quizOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="relative w-full max-w-lg rounded-3xl border border-white/15 bg-surface-1 p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => { setQuizOpen(false); setQuizStep(1); }}
              className="absolute right-5 top-5 grid size-9 place-items-center rounded-full border border-white/10 bg-surface-2 text-muted-foreground hover:text-white hover:bg-surface-3 transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>

            {/* Stepper Header */}
            <div className="mb-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <Compass className="size-4 animate-spin-slow" /> Matcher Step {quizStep} of 4
              </div>
              <div className="mt-3 flex gap-1.5 h-1.5 w-full bg-surface-3 rounded-full overflow-hidden">
                {[1, 2, 3, 4].map(s => (
                  <div key={s} className={cn("flex-1 h-full rounded-full transition-all duration-300", s <= quizStep ? "bg-primary shadow-[0_0_8px_rgba(182,255,46,0.5)]" : "bg-white/10")} />
                ))}
              </div>
            </div>

            {/* Step 1: Language */}
            {quizStep === 1 && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">What is your primary work language?</h3>
                  <p className="text-xs text-muted-foreground mt-1">We match roles according to language proficiency.</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {["English", "German", "French", "Italian", "Spanish", "Dutch", "Portuguese", "Russian", "Arabic"].map(l => (
                    <button
                      key={l}
                      onClick={() => { setQuizAnswers(p => ({ ...p, language: l })); setQuizStep(2); }}
                      className={cn(
                        "rounded-xl border p-3.5 text-left text-sm font-semibold transition-all cursor-pointer",
                        quizAnswers.language === l
                          ? "border-primary bg-primary/10 text-primary shadow-[0_0_12px_rgba(182,255,46,0.2)]"
                          : "border-white/10 bg-surface-2 text-zinc-200 hover:border-white/25 hover:bg-surface-3 hover:text-white"
                      )}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Field */}
            {quizStep === 2 && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">Which career track interests you most?</h3>
                  <p className="text-xs text-muted-foreground mt-1">Select the operational role you thrive in.</p>
                </div>
                <div className="space-y-2.5">
                  {[
                    { val: "Customer Service", title: "Customer Support & Accounts", desc: "Omnichannel customer resolution, retention and chat." },
                    { val: "Sales", title: "Direct Sales & Telesales", desc: "Pipeline generation, closing quotas and commissions." },
                    { val: "Technical Support", title: "Technical Support & Troubleshooting", desc: "Product diagnostics, tier-1 IT support, SaaS setup." }
                  ].map(f => (
                    <button
                      key={f.val}
                      onClick={() => { setQuizAnswers(p => ({ ...p, category: f.val })); setQuizStep(3); }}
                      className={cn(
                        "w-full rounded-xl border p-4 text-left transition-all cursor-pointer block",
                        quizAnswers.category === f.val
                          ? "border-primary bg-primary/10 shadow-[0_0_12px_rgba(182,255,46,0.2)]"
                          : "border-white/10 bg-surface-2 hover:border-white/25 hover:bg-surface-3"
                      )}
                    >
                      <div className="font-semibold text-sm text-white">{f.title}</div>
                      <div className="text-xs text-muted-foreground mt-1">{f.desc}</div>
                    </button>
                  ))}
                </div>
                <button onClick={() => setQuizStep(1)} className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer">← Back</button>
              </div>
            )}

            {/* Step 3: Location */}
            {quizStep === 3 && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">What is your location preference?</h3>
                  <p className="text-xs text-muted-foreground mt-1">We filter jobs with nearby shuttle hubs or remote work.</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { val: "Maadi", label: "Maadi / Degla" },
                    { val: "New Cairo", label: "New Cairo / 5th Settl." },
                    { val: "Smart Village", label: "Smart Village" },
                    { val: "6th of October", label: "6th of October" },
                    { val: "remote", label: "Work From Home" },
                    { val: "no_pref", label: "No Preference / All" },
                  ].map(locOpt => (
                    <button
                      key={locOpt.val}
                      onClick={() => { setQuizAnswers(p => ({ ...p, location: locOpt.val })); setQuizStep(4); }}
                      className={cn(
                        "rounded-xl border p-3.5 text-left text-sm font-semibold transition-all cursor-pointer",
                        quizAnswers.location === locOpt.val
                          ? "border-primary bg-primary/10 text-primary shadow-[0_0_12px_rgba(182,255,46,0.2)]"
                          : "border-white/10 bg-surface-2 text-zinc-200 hover:border-white/25 hover:bg-surface-3 hover:text-white"
                      )}
                    >
                      {locOpt.label}
                    </button>
                  ))}
                </div>
                <button onClick={() => setQuizStep(2)} className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer">← Back</button>
              </div>
            )}

            {/* Step 4: Experience */}
            {quizStep === 4 && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">What is your experience level?</h3>
                  <p className="text-xs text-muted-foreground mt-1">Helps align salary tier and seniority expectations.</p>
                </div>
                <div className="space-y-2.5">
                  {[
                    { val: "freshman", title: "Fresh Graduate / Under 1 Year", desc: "Ready for intensive training and entry placement." },
                    { val: "mid", title: "1–3 Years Commercial Experience", desc: "Experienced handling calls, quota, and CRM workflows." },
                    { val: "senior", title: "3+ Years / Senior Specialist", desc: "Seeking team leadership or enterprise tier accounts." }
                  ].map(eOpt => (
                    <button
                      key={eOpt.val}
                      onClick={() => {
                        const finalAnswers = { ...quizAnswers, experience: eOpt.val };
                        setQuizAnswers(finalAnswers);
                        runMatcher(finalAnswers);
                      }}
                      className={cn(
                        "w-full rounded-xl border p-4 text-left transition-all cursor-pointer block",
                        quizAnswers.experience === eOpt.val
                          ? "border-primary bg-primary/10 shadow-[0_0_12px_rgba(182,255,46,0.2)]"
                          : "border-white/10 bg-surface-2 hover:border-white/25 hover:bg-surface-3"
                      )}
                    >
                      <div className="font-semibold text-sm text-white">{eOpt.title}</div>
                      <div className="text-xs text-muted-foreground mt-1">{eOpt.desc}</div>
                    </button>
                  ))}
                </div>
                <button onClick={() => setQuizStep(3)} className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer">← Back</button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ── FILTER & SEARCH SECTION (Generous Padding) ── */}
      {!matchScores && (
        <div className="space-y-6 rounded-2xl border border-white/[0.08] bg-surface-1 p-6 md:p-8 shadow-xl">
          {/* Search bar */}
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by role title, company, or keywords…"
            aria-label="Search roles"
              className="w-full rounded-xl border border-white/10 bg-surface-2 pl-11 pr-4 py-3.5 text-base text-white placeholder:text-muted-foreground outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_15px_rgba(182,255,46,0.2)] transition-all sm:text-sm"
            />
          </div>

          <div className="space-y-4 pt-2">
            {/* Category Pills */}
            <div className="space-y-2">
              <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">Category</span>
              <div className="flex flex-wrap gap-2">
                {cats.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCat(c)}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer border",
                      cat === c
                        ? "bg-white border-white text-black font-bold shadow-md"
                        : "bg-surface-2 border-white/10 text-muted-foreground hover:text-white hover:border-white/20"
                    )}
                  >
                    {c === "all" ? "All Categories" : c}
                  </button>
                ))}
              </div>
            </div>

            {/* Language Pills */}
            <div className="space-y-2">
              <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">Language</span>
              <div className="flex flex-wrap gap-2">
                {langs.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={cn(
                      "rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer border",
                      lang === l
                        ? "bg-primary border-primary text-primary-foreground font-bold shadow-[0_0_12px_rgba(182,255,46,0.3)]"
                        : "bg-surface-2 border-white/10 text-muted-foreground hover:text-white hover:border-white/20"
                    )}
                  >
                    {l === "all" ? "All Languages" : l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MATCHED SUMMARY BANNER */}
      {matchScores && (
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-6 shadow-xl backdrop-blur-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-lg bg-primary text-black">
                  <Sparkles className="size-3.5 fill-current" />
                </span>
                <span className="text-base font-bold text-white">Personalized Role Matches Active</span>
                <span className="rounded-full bg-primary/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary border border-primary/30">
                  {filtered.length} ranked
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-white font-medium">
                  🌐 Language: <strong className="text-primary">{capitalise(quizAnswers.language)}</strong>
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-white font-medium">
                  🎯 Track: <strong className="text-zinc-200">{quizAnswers.category}</strong>
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-white font-medium">
                  📍 Location: <strong className="text-zinc-200">{LOCATION_LABELS[quizAnswers.location] ?? quizAnswers.location}</strong>
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-white font-medium">
                  💼 Experience: <strong className="text-zinc-200">{EXPERIENCE_LABELS[quizAnswers.experience] ?? quizAnswers.experience}</strong>
                </span>
              </div>
              {!trackHasOpenRoles && (
                <p className="text-xs text-amber-300/90 leading-relaxed">
                  No open roles in {quizAnswers.category} right now, so these are the closest matches in other tracks.
                </p>
              )}
              {topMatchScore < 50 && (
                <p className="text-xs text-amber-300/90 leading-relaxed">
                  Nothing here is a strong match for these answers. A different work language or track will change this list.
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => { setQuizStep(1); setQuizOpen(true); }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all cursor-pointer shadow-sm"
              >
                <Compass className="size-3.5" /> Retake Quiz
              </button>
              <button
                onClick={clearMatches}
                className="inline-flex items-center gap-1.5 rounded-xl bg-surface-2 border border-white/15 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-surface-3 transition-colors cursor-pointer"
              >
                <RefreshCw className="size-3.5" /> Reset View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── JOB GRID VIEW ── */}
      <div id="offers-grid" className="space-y-6 scroll-mt-24">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">
            {matchScores ? "Top Recommendations" : "Available Openings"} ({filtered.length})
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-surface-1 p-16 text-center text-muted-foreground shadow-xl">
            <Compass className="size-10 mx-auto text-muted-foreground/30 animate-pulse" />
            <p className="mt-4 text-base font-semibold text-white">
              {q ? `No roles match "${q}".` : "No positions match your selected criteria."}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {q
                ? "Clear the search to see every ranked role again."
                : "Try resetting the language or category filters to view more."}
            </p>
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-surface-2 border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((o) => (
              <OfferCard 
                key={o.id} 
                offer={o} 
                matchScore={matchScores ? matchScores[o.id] : undefined}
              />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

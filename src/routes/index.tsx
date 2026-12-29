import { createFileRoute, Link } from "@tanstack/react-router";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import {
  ArrowRight, CheckCircle2, Mic, FileCheck, Users2, Sparkles,
  Zap, TrendingUp, Phone, Headphones, Star, MessageSquare, Upload,
  ChevronRight, Clock, Shield
} from "lucide-react";
import { listOffers } from "@/lib/offers.functions";
import { hubPath, liveHubs } from "@/lib/job-hubs";
import { OfferCard } from "@/components/offer-card";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
});

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(offersQO),
  head: () => ({
    meta: [
      { title: "Sales & Call Center Jobs in Egypt | QuickHire" },
      {
        name: "description",
        content:
          "Apply once with your CV, add a short voice note if you want, and the hiring team decides. Sales, call centre and support roles across Egypt.",
      },
      {
        name: "keywords",
        content:
          "sales jobs Egypt, call center jobs Cairo, وظائف مصر, telesales jobs, customer service jobs Egypt, recruitment Egypt, job vacancies Cairo",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/") },
      { property: "og:title", content: "QuickHire Egypt – Sales & Call Center Jobs" },
      {
        property: "og:description",
        content:
          "Sales, call center and business development jobs in Egypt. Apply once with your CV and an optional voice note, and the hiring team hears you.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "QuickHire Egypt – Sales & Call Center Jobs" },
      {
        name: "twitter:description",
        content:
          "Sales, call center and business development jobs in Egypt. Apply once with your CV and an optional voice note, and the hiring team hears you.",
      },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/") }],
  }),
  component: Home,
});

const ROLE_CATEGORIES = [
  {
    icon: TrendingUp,
    title: "Sales Representatives",
    desc: "B2B and B2C direct sales roles across leading Egyptian enterprises",
  },
  {
    icon: Phone,
    title: "Cold Callers & SDRs",
    desc: "Outbound prospecting, international outreach & pipeline generation",
  },
  {
    icon: Headphones,
    title: "Call Center Specialists",
    desc: "Inbound & outbound multilingual customer and support accounts",
  },
  {
    icon: MessageSquare,
    title: "Customer Support Reps",
    desc: "Omnichannel customer resolution, retention and relationship building",
  },
  {
    icon: Users2,
    title: "Account Executives",
    desc: "Enterprise closing, client relationships and revenue acceleration",
  },
  {
    icon: Zap,
    title: "Business Development",
    desc: "Strategic partner acquisition, commercial expansion and new ventures",
  },
];

const PLATFORM_PILLARS = [
  {
    title: "Your Own Voice, Heard",
    badge: "60 sec",
    text: "Your voice note reaches the hiring manager exactly as you recorded it. They listen to it and decide, with no automatic grading between you and the employer.",
  },
  {
    title: "Wave Gate-Pass Logistics",
    badge: "Anti-No-Show",
    text: "Confirmed candidates receive a verified Assessment Gate Pass with Google Maps pin, shuttle pickup point, and 1-tap attendance confirmation so interview days run on time.",
  },
  {
    title: "Zero Candidate Fees · Fixed Employer Fee",
    badge: "100% Clear",
    text: "Candidates never pay a single pound. Employers see a published fixed fee per successful hire by language tier—zero surprises on your invoice.",
  },
];

function Home() {
  const { data: offers } = useSuspenseQuery(offersQO);
  // A role on hold is not open to apply to, so it does not count as live and it
  // is not shown on the front page. The board carries both; the front page
  // answers one question: what can I apply to today.
  const openRoles = offers.filter((o) => o.status !== "on_hold");
  const languages = new Set(openRoles.map((o) => o.language).filter(Boolean));
  const featured = openRoles.filter((o) => o.featured).slice(0, 6);
  const showcase = featured.length ? featured : openRoles.slice(0, 6);
  // The hub pages are how a search lands here, so they get a real link from the
  // front page instead of living only in the sitemap.
  const hubs = liveHubs(openRoles);

  return (
    <div className="bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* ── HERO SECTION (Generous Dark Space + Neon Glow Accent) ── */}
      <section className="relative overflow-hidden bg-hero py-24 md:py-36 border-b border-white/[0.06]">
        {/* Subtle grid pattern & obsidian radial background */}
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:4rem_4rem] pointer-events-none" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 size-[650px] rounded-full bg-primary/[0.07] blur-[120px] pointer-events-none" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 md:grid-cols-12 md:px-8">
          <div className="md:col-span-7 space-y-8">
            {/* Top pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300 shadow-lg">
              <Sparkles className="size-3.5 text-primary" />
              <span>Egypt's Sales &amp; Call Center Hiring Platform</span>
            </div>

            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.08]">
              Get hired in sales &amp; call center.
            </h1>

            <p className="max-w-xl text-lg md:text-xl text-[#E4E4E7]/90 leading-relaxed font-normal">
              Apply once with your CV, and add a short voice note if you want the hiring team to hear you. Your recording goes straight to them.
            </p>

            {/* Actionable Visual Guide: 1 Primary Lime Green CTA per view */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/offers"
                className="group inline-flex items-center gap-3 rounded-xl bg-primary px-8 py-4 text-base font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.35)] hover:shadow-[0_0_25px_rgba(182,255,46,0.65)] hover:bg-[#c2ff47] active:scale-[0.98] transition-all duration-200"
              >
                <span>Browse Open Jobs</span>
                <ArrowRight className="size-4.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-7 py-4 text-base font-semibold text-white shadow-sm hover:border-white/30 hover:bg-white/[0.08] active:scale-[0.98] transition-all duration-200"
              >
                How It Works
              </Link>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-6 max-w-md border-t border-white/10 pt-8">
              {[
                // Both counts come from the live board, so a number on the page
                // can be checked against the list below it. Nothing here is a
                // promise: how fast an employer answers is not ours to promise.
                { k: String(openRoles.length), v: "Open Roles" },
                { k: String(languages.size), v: "Languages" },
                { k: "100%", v: "Free to Apply" },
              ].map(({ k, v }) => (
                <div key={v} className="space-y-1">
                  <div className="font-display text-3xl font-extrabold text-white">{k}</div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: How applications are reviewed */}
          <div className="relative hidden md:flex md:col-span-5 flex-col justify-center gap-5">
            <div className="relative rounded-3xl border border-white/10 bg-surface-1 p-7 shadow-2xl shadow-black/80 backdrop-blur-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-primary" />
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">How You Are Reviewed</span>
                </div>
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  By a Person
                </span>
              </div>
              <div className="font-display text-xl font-bold text-white">Your CV + Your Voice</div>
              <div className="mt-1 text-sm text-muted-foreground">Sent to the hiring team exactly as you submitted them</div>

              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-white/10 bg-surface-2 p-2.5">
                  <div className="text-muted-foreground text-[10px] uppercase font-semibold">CV</div>
                  <div className="text-white font-bold mt-0.5">Reviewed</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-surface-2 p-2.5">
                  <div className="text-muted-foreground text-[10px] uppercase font-semibold">Voice note</div>
                  <div className="text-white font-bold mt-0.5">Listened to</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-surface-2 p-2.5">
                  <div className="text-muted-foreground text-[10px] uppercase font-semibold">Answers</div>
                  <div className="text-white font-bold mt-0.5">Reviewed</div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs">
                <span className="text-zinc-300 font-medium">Direct Employer Audio Review</span>
                <span className="font-semibold text-primary">{openRoles.length} Open Roles →</span>
              </div>
            </div>

            <div className="ml-8 -mt-1 rounded-2xl border border-white/10 bg-surface-2 p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Shield className="size-4 text-primary" />
                  <span>Privacy &amp; Gate-Pass Protection</span>
                </div>
                <Link to="/privacy" className="text-[11px] font-semibold text-primary hover:underline">
                  Privacy Policy →
                </Link>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#E4E4E7]/90">
                Your CV and voice note are shared only with the hiring team for the role you apply to—plus a verified Gate Pass if invited to an interview wave.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-6 pt-6 md:px-8">
        <NewsletterSignup variant="inline" />
      </div>

      {/* ── ROLE CATEGORIES (Spacious Grid + Layered Depth) ── */}
      <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 md:px-8">
        <div className="mb-14 text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-2 px-3.5 py-1 text-xs font-semibold tracking-wider uppercase text-zinc-300">
            Specialized Recruitment
          </span>
          <h2 className="font-display text-3xl md:text-5xl font-bold text-white tracking-tight">
            Roles We Place Daily
          </h2>
          <p className="text-base text-muted-foreground leading-relaxed">
            We focus exclusively on revenue-generating and customer-facing roles in Egypt, ensuring targeted company matches.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_CATEGORIES.map(({ icon: Icon, title, desc }) => (
            <Link
              key={title}
              to="/offers"
              className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-surface-1 p-7 shadow-xl shadow-black/40 transition-all duration-300 hover:border-white/20 hover:bg-surface-2 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/70"
            >
              <div>
                <div className="mb-5 grid size-12 place-items-center rounded-xl border border-white/10 bg-surface-2 text-white group-hover:border-primary/40 group-hover:text-primary transition-colors">
                  <Icon className="size-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-white group-hover:text-primary transition-colors">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#E4E4E7]/80">
                  {desc}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground group-hover:text-white transition-colors">
                <span>View open positions</span>
                <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS (3 Simple Steps + Obsidian Surfaces) ── */}
      <section className="border-y border-white/[0.06] bg-surface-1/40 py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <div className="mb-16 text-center max-w-2xl mx-auto space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-2 px-3.5 py-1 text-xs font-semibold tracking-wider uppercase text-zinc-300">
              The Process
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold text-white tracking-tight">
              From Application to Offer
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              No endless forms. No recruiter ghosting. A transparent pipeline built for Egyptian professionals.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                icon: FileCheck,
                step: "01",
                title: "Choose a Verified Role",
                body: "Explore pre-vetted positions with clear salary packages, shift hours, and language criteria. No ambiguous postings.",
              },
              {
                icon: Mic,
                step: "02",
                title: "Apply with CV & Optional Voice Note",
                body: "Upload your CV and record a short voice pitch directly from your smartphone or desktop. Show your real communication strength.",
              },
              {
                icon: Users2,
                step: "03",
                title: "Direct HR Interview",
                body: "The hiring team reviews your CV, your answers and, if you recorded one, your voice note, then arranges a direct interview with the employer.",
              },
            ].map(({ icon: Icon, step, title, body }) => (
              <div
                key={title}
                className="relative flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-surface-1 p-8 shadow-xl shadow-black/40 transition-all duration-300 hover:border-white/20"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="grid size-12 place-items-center rounded-xl border border-white/10 bg-surface-2 text-white">
                      <Icon className="size-5" />
                    </div>
                    <span className="text-sm font-mono font-bold text-zinc-500">
                      STEP {step}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#E4E4E7]/80">
                    {body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BROWSE BY ROLE, LANGUAGE AND CITY ── */}
      {hubs.length ? (
        <section className="mx-auto max-w-7xl px-6 pt-20 md:pt-28 md:px-8">
          <div className="mb-8 max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-2 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Browse
            </span>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
              Find the group that matches you
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Each one is a live list: only roles that are open today, with the pay exactly as the employer wrote it.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {hubs.map((hub) => (
              <a
                key={hub.slug}
                href={hubPath(hub, "en")}
                className="rounded-full border border-white/12 bg-surface-1 px-4 py-2 text-sm text-zinc-200 transition-colors hover:border-primary/40 hover:text-white"
              >
                {hub.en.h1}
              </a>
            ))}
            <a
              href="/ar"
              className="rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary"
            >
              بالعربي
            </a>
          </div>
        </section>
      ) : null}

      {/* ── FEATURED OFFERS SHOWCASE ── */}
      <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 md:px-8">
        <div className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="size-3" /> Live Openings
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold text-white tracking-tight">
              Featured Opportunities
            </h2>
            <p className="text-base text-muted-foreground">
              Each listing shows the salary, the shift and the language the role needs, in full.
            </p>
          </div>
          <Link
            to="/offers"
            className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-primary transition-colors"
          >
            <span>View all {openRoles.length} openings</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {showcase.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {showcase.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-surface-1 p-16 text-center">
            <Zap className="mx-auto size-10 text-muted-foreground/40" />
            <p className="mt-4 font-display text-xl text-white">New positions being verified</p>
            <p className="mt-2 text-sm text-muted-foreground">Check back shortly — new batches are released daily.</p>
          </div>
        )}

        <div className="mt-10 text-center sm:hidden">
          <Link
            to="/offers"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.3)]"
          >
            View all {openRoles.length} jobs <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* ── PLATFORM GUARANTEES ── */}
      <section className="border-t border-white/[0.06] bg-surface-1/30 py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <div className="mb-16 text-center max-w-2xl mx-auto space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-2 px-3.5 py-1 text-xs font-semibold tracking-wider uppercase text-zinc-300">
              Built For Transparency
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold text-white tracking-tight">
              Why Candidates &amp; Employers Use QuickHire
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Plain requirements, real audio playback, and verified interview-day logistics, with zero guesswork.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PLATFORM_PILLARS.map((p) => (
              <div
                key={p.title}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-surface-1 p-7 shadow-xl shadow-black/40 transition-all duration-300 hover:border-white/20"
              >
                <div className="space-y-4">
                  <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {p.badge}
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">{p.title}</h3>
                  <p className="text-sm leading-relaxed text-[#E4E4E7]/90 font-normal">
                    {p.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HIGH-CONVERSION TRUST BANNER (1 Primary CTA) ── */}
      <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 md:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-surface-1 via-surface-2 to-surface-1 p-10 md:p-16 shadow-2xl shadow-black/90">
          <div className="absolute right-0 top-0 size-96 rounded-full bg-primary/[0.08] blur-[100px] pointer-events-none" />

          <div className="relative grid md:grid-cols-12 gap-12 items-center">
            <div className="md:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                100% Free For Candidates
              </span>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-white leading-tight">
                Ready to accelerate your hiring journey?
              </h2>
              <p className="text-base text-[#E4E4E7]/90 leading-relaxed max-w-xl font-normal">
                Apply for sales and customer operations roles across Egypt with one profile: your CV, your voice, and the answers the role asks for. No fees, no hidden strings, and full privacy protection for your personal contact details.
              </p>
              <div className="pt-2">
                <Link
                  to="/offers"
                  className="group inline-flex items-center gap-3 rounded-xl bg-primary px-8 py-4 text-base font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.35)] hover:shadow-[0_0_25px_rgba(182,255,46,0.65)] hover:bg-[#c2ff47] active:scale-[0.98] transition-all duration-200"
                >
                  <span>Explore All Openings</span>
                  <ArrowRight className="size-4.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            <div className="md:col-span-5 grid gap-3">
              {[
                { icon: Shield, text: "Only the employer you applied to can see your CV and recording" },
                { icon: Mic, text: "Voice note review in English & German" },
                { icon: Phone, text: "Direct WhatsApp handoff to HR teams" },
                { icon: Clock, text: "Your recording goes to the hiring team with your CV" },
                { icon: CheckCircle2, text: "Comprehensive interview prep packs" },
              ].map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-surface-1/90 px-5 py-3.5 text-sm text-zinc-200 shadow-md"
                >
                  <Icon className="size-4 shrink-0 text-primary" />
                  <span className="font-medium">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <NewsletterSignup variant="floating" />
      </div>
  );
}

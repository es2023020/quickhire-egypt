import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Mic, Receipt, Volume2, FileText } from "lucide-react";
import { RESOURCE_PAGES, resourcePath } from "@/content/resources";
import { siteUrl } from "@/lib/site";

export const Route = createFileRoute("/resources/")({
  head: () => ({
    meta: [
      { title: "Resources: apply better, interview better | QuickHire" },
      {
        name: "description",
        content:
          "Short, practical guides for Egyptian call centre and sales applicants: the voice note, the automated voice test, reading a pay line, and the words on an advert.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/resources") },
      { property: "og:title", content: "Resources | QuickHire" },
      {
        property: "og:description",
        content:
          "The voice note, the voice test, the pay line and the abbreviations on the advert, explained without filler.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Resources | QuickHire" },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/resources") }],
  }),
  component: ResourcesHub,
});

const ICONS: Record<string, typeof Mic> = {
  "voice-note": Mic,
  "voice-test": Volume2,
  "pay-line": Receipt,
  "advert-words": FileText,
};

function ResourcesHub() {
  return (
    <div className="bg-background text-foreground">
      <section className="relative overflow-hidden bg-hero py-16 md:py-24 border-b border-white/[0.06]">
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:4rem_4rem] pointer-events-none" />
        <div className="relative mx-auto max-w-3xl px-6 md:px-8 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300">
            <BookOpen className="size-3.5 text-primary" /> Resources
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            The part nobody explains.
          </h1>
          <p className="text-base text-[#E4E4E7]/90 leading-relaxed max-w-2xl">
            Four short guides for the things that decide an application in Egypt: how to record the voice note, what the
            automated English test scores, how to read a pay line, and what the abbreviations on an advert mean.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-12 md:py-16 md:px-8 space-y-4">
        {RESOURCE_PAGES.map((page) => {
          const Icon = ICONS[page.slug] ?? BookOpen;
          return (
            <Link
              key={page.slug}
              to={resourcePath(page.slug)}
              className="block rounded-2xl border border-white/[0.08] bg-surface-1 p-6 hover:border-primary/40 transition-colors"
            >
              <div className="flex items-start gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-surface-2 text-primary">
                  <Icon className="size-4" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-white">{page.nav}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#E4E4E7]/85">{page.description}</p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    Read it <ArrowRight className="size-3" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        <Link to="/salaries" className="block rounded-2xl border border-primary/25 bg-primary/10 p-6 hover:border-primary/50 transition-colors">
          <h2 className="font-display text-xl font-bold text-white">What the board pays, by language</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#E4E4E7]/85">
            Every open role with the pay line exactly as it was written, grouped by the language the account runs in.
          </p>
        </Link>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link to="/prep" className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 hover:border-white/20 transition-colors">
            <h3 className="font-display text-base font-bold text-white">Interview prep kit</h3>
            <p className="mt-1 text-xs text-[#E4E4E7]/80">Scripts, phrasing and practice for the interview itself.</p>
          </Link>
          <Link to="/newsletter" className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 hover:border-white/20 transition-colors">
            <h3 className="font-display text-base font-bold text-white">The QuickHire Letter</h3>
            <p className="mt-1 text-xs text-[#E4E4E7]/80">One short letter a week with the roles worth your time.</p>
          </Link>
          <Link to="/referrals" className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 hover:border-white/20 transition-colors">
            <h3 className="font-display text-base font-bold text-white">Refer &amp; earn</h3>
            <p className="mt-1 text-xs text-[#E4E4E7]/80">Send a role to a friend and earn if they are hired.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}

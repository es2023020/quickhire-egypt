import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Mail } from "lucide-react";
import { ISSUES, LATEST_ISSUE, issueLabel } from "@/content/newsletter";
import { siteUrl } from "@/lib/site";

export const Route = createFileRoute("/newsletter/")({
  head: () => ({
    meta: [
      { title: "The QuickHire Letter: weekly sales and call centre jobs in Egypt" },
      {
        name: "description",
        content:
          "One short letter every Sunday: the sales and call centre roles worth applying to in Egypt, with the pay copied exactly as the employer gave it.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/newsletter") },
      { property: "og:title", content: "The QuickHire Letter: weekly jobs, weekly answers" },
      {
        property: "og:description",
        content:
          "One short letter every Sunday: the roles worth your time in Egypt, and one useful thing about this market.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "The QuickHire Letter: weekly jobs, weekly answers" },
      {
        name: "twitter:description",
        content:
          "One short letter every Sunday: the roles worth your time in Egypt, and one useful thing about this market.",
      },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/newsletter") }],
  }),
  component: NewsletterArchive,
});

function NewsletterArchive() {
  return (
    <div className="bg-background text-foreground">
      <section className="relative overflow-hidden bg-hero py-20 md:py-24 border-b border-white/[0.06]">
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:4rem_4rem] pointer-events-none" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 size-96 rounded-full bg-primary/[0.08] blur-[100px] pointer-events-none" />

        <div className="relative mx-auto max-w-3xl px-6 md:px-8 space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300">
            <Mail className="size-3.5 text-primary" /> Every Sunday
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            The QuickHire Letter
          </h1>
          <p className="max-w-2xl text-base md:text-lg text-[#E4E4E7]/90 leading-relaxed">
            One short letter a week for people looking for sales and call centre work in Egypt. The
            roles worth applying to, the pay copied exactly as the employer gave it, and one useful
            thing you can use the same day. No "urgent" listings that are two years old.
          </p>
          {LATEST_ISSUE && (
            <div className="pt-2">
              <Link
                to="/newsletter/$slug"
                params={{ slug: LATEST_ISSUE.slug }}
                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.25)] hover:shadow-[0_0_20px_rgba(182,255,46,0.55)] hover:bg-[#c4ff47] transition-all"
              >
                <span>Read the latest issue</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16 md:py-20 md:px-8">
        <h2 className="font-display text-2xl font-bold text-white mb-6">All issues</h2>
        {ISSUES.length === 0 ? (
          <p className="text-sm text-muted-foreground">The first issue is being written.</p>
        ) : (
          <ul className="space-y-4">
            {ISSUES.map((issue) => (
              <li key={issue.slug}>
                <Link
                  to="/newsletter/$slug"
                  params={{ slug: issue.slug }}
                  className="block rounded-2xl border border-white/[0.08] bg-surface-1 p-6 shadow-xl shadow-black/40 transition-all hover:border-white/20 hover:bg-surface-2"
                >
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 text-primary" />
                      {issueLabel(issue)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-white leading-snug">
                    {issue.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#E4E4E7]/85">{issue.dek}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    Read issue {String(issue.number).padStart(2, "0")}
                    <ArrowRight className="size-3.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-12 rounded-2xl border border-white/10 bg-surface-2 p-6">
          <h2 className="font-display text-lg font-bold text-white">How it reaches you</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Every issue is published here first, so nothing is lost in an inbox. Email delivery
            starts as soon as QuickHire's own domain is live and the sending setup is in place;
            until then this page is the newsletter.
          </p>
          <Link
            to="/offers"
            className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
          >
            Browse the roles open right now <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

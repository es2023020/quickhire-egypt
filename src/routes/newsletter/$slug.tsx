import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Briefcase, MapPin, Wallet } from "lucide-react";
import { ISSUES, issueBySlug, issueLabel, issuePath } from "@/content/newsletter";
import { NewsletterBody } from "@/components/newsletter-body";
import { listOffers } from "@/lib/offers.functions";
import { siteUrl } from "@/lib/site";

/**
 * An issue is a snapshot, so a role in it can close after publication. The board
 * is checked on the client and any role that is no longer live is labelled, with
 * a link to what is open now. Until the check comes back, the apply link stays:
 * a failed fetch must never tell a candidate a job is closed.
 */
const liveOffersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/newsletter/$slug")({
  loader: ({ params }) => {
    const issue = issueBySlug(params.slug);
    if (!issue) throw notFound();
    return { issue };
  },
  head: ({ loaderData }) => {
    const issue = loaderData?.issue;
    if (!issue) {
      return { meta: [{ title: "Issue not found | QuickHire Egypt" }] };
    }
    const url = siteUrl(issuePath(issue.slug));
    const title = `Issue ${String(issue.number).padStart(2, "0")}: ${issue.title} | QuickHire Letter`;
    return {
      meta: [
        { title },
        { name: "description", content: issue.dek },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:title", content: issue.title },
        { property: "og:description", content: issue.dek },
        { property: "og:image", content: siteUrl("/og-image.png") },
        { property: "article:published_time", content: issue.publishedAt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: issue.title },
        { name: "twitter:description", content: issue.dek },
        { name: "twitter:image", content: siteUrl("/og-image.png") },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: IssuePage,
});

function IssuePage() {
  const { issue } = Route.useLoaderData();
  const { data: liveOffers } = useQuery(liveOffersQO);
  const checked = liveOffers !== undefined;
  const liveSlugs = new Set((liveOffers ?? []).map((o) => o.slug));
  const index = ISSUES.findIndex((i) => i.slug === issue.slug);
  const newer = index > 0 ? ISSUES[index - 1] : undefined;
  const older = index >= 0 && index < ISSUES.length - 1 ? ISSUES[index + 1] : undefined;

  return (
    <div className="bg-background text-foreground">
      <article className="mx-auto max-w-3xl px-6 py-14 md:py-20 md:px-8">
        <Link
          to="/newsletter"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-white transition-colors"
        >
          <ArrowLeft className="size-3.5" /> All issues
        </Link>

        <header className="mt-6 border-b border-white/[0.08] pb-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary">
            {issueLabel(issue)}
          </div>
          <h1 className="mt-3 font-display text-3xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            {issue.title}
          </h1>
          <p className="mt-4 text-base md:text-lg leading-relaxed text-[#E4E4E7]/85">{issue.dek}</p>
        </header>

        <div className="mt-8">
          <NewsletterBody blocks={issue.opening} />
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-white">Roles worth your time</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{issue.rolesIntro}</p>

          <div className="mt-6 space-y-4">
            {issue.roles.map((role) => {
              const closed = checked && !liveSlugs.has(role.offerSlug);
              return (
                <div
                  key={role.offerSlug}
                  className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 shadow-xl shadow-black/40"
                >
                  <h3 className="font-display text-lg font-bold text-white leading-snug">
                    {role.title}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="size-3.5 text-primary" /> {role.employer}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-primary" /> {role.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                      <Wallet className="size-3.5 text-primary" /> {role.pay}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#E4E4E7]/85">{role.note}</p>
                  {closed ? (
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Closed since we published this
                      </span>
                      <Link to="/offers" className="text-sm font-bold text-primary hover:underline">
                        See what is open now
                      </Link>
                    </div>
                  ) : (
                    <Link
                      to="/offers/$slug"
                      params={{ slug: role.offerSlug }}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                    >
                      See the listing and apply <ArrowRight className="size-4" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-white">{issue.useful.heading}</h2>
          <div className="mt-5">
            <NewsletterBody blocks={issue.useful.blocks} />
          </div>
        </section>

        <section className="mt-12 border-t border-white/[0.08] pt-8">
          <NewsletterBody blocks={issue.closing} />
        </section>

        <nav className="mt-12 flex flex-col gap-3 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
          {older ? (
            <Link
              to="/newsletter/$slug"
              params={{ slug: older.slug }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-white"
            >
              <ArrowLeft className="size-4" /> Issue {String(older.number).padStart(2, "0")}
            </Link>
          ) : (
            <span />
          )}
          {newer ? (
            <Link
              to="/newsletter/$slug"
              params={{ slug: newer.slug }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-white sm:text-right"
            >
              Issue {String(newer.number).padStart(2, "0")} <ArrowRight className="size-4" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </div>
  );
}

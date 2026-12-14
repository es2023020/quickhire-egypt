import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Wallet } from "lucide-react";
import { listOffers } from "@/lib/offers.functions";
import type { Offer } from "@/lib/offers.types";
import { siteUrl } from "@/lib/site";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export const Route = createFileRoute("/salaries")({
  head: () => ({
    meta: [
      { title: "What call centre and sales roles pay in Egypt, by language | QuickHire" },
      {
        name: "description",
        content:
          "The pay written on every role on the QuickHire board, grouped by the language the account runs in. Our own figures, from our own listings, with the date they were read.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/salaries") },
      { property: "og:title", content: "Pay by language | QuickHire" },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Pay by language | QuickHire" },
    ],
    links: [{ rel: "canonical", href: siteUrl("/salaries") }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(offersQO),
  component: SalariesPage,
});

// The pay lines are shown exactly as they are written on the listing. Nothing is
// averaged, converted or rounded: a number that has been through an average is a
// number nobody can check against the advert it came from.
function groupByLanguage(offers: Offer[]) {
  const groups = new Map<string, Offer[]>();
  for (const o of offers) {
    if (o.status === "on_hold") continue;
    const key = (o.language || "English").trim();
    const list = groups.get(key) ?? [];
    list.push(o);
    groups.set(key, list);
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
}

function SalariesPage() {
  const { data: offers } = useSuspenseQuery(offersQO);
  const groups = groupByLanguage(offers);
  const readOn = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="bg-background text-foreground">
      <section className="relative overflow-hidden bg-hero py-16 md:py-24 border-b border-white/[0.06]">
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:4rem_4rem] pointer-events-none" />
        <div className="relative mx-auto max-w-3xl px-6 md:px-8 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300">
            <Wallet className="size-3.5 text-primary" /> Pay
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            What the board pays, by language.
          </h1>
          <p className="text-base text-[#E4E4E7]/90 leading-relaxed max-w-2xl">
            Every role on QuickHire, grouped by the language the account runs in, with the pay written on the listing
            exactly as the employer gave it to us.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 md:py-16 md:px-8 space-y-8">
        <div className="rounded-2xl border border-primary/25 bg-primary/10 p-5 space-y-2">
          <h2 className="font-display text-base font-bold text-white">Where these numbers come from</h2>
          <p className="text-sm leading-relaxed text-[#E4E4E7]/90">
            They are QuickHire's own figures: the pay line on each listing, written by us from what the employer told
            us. The board does not name the employer on a listing, so no figure here is attributed to a company, and we
            do not present one as an advert quote. Read on {readOn}.
          </p>
          <p className="text-sm leading-relaxed text-[#E4E4E7]/90">
            Nothing is averaged or converted. Gross and net are different numbers and we do not treat them as the same
            one: where a listing says gross, it is gross.
          </p>
        </div>

        {groups.map(([language, roles]) => (
          <div key={language} className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              {language} <span className="text-sm font-normal text-zinc-400">({roles.length} open)</span>
            </h2>
            <ul className="space-y-2">
              {roles.map((o) => (
                <li key={o.id} className="rounded-xl border border-white/[0.08] bg-surface-1 p-4 flex flex-wrap items-baseline justify-between gap-2">
                  <Link to="/offers/$slug" params={{ slug: o.slug }} className="text-sm font-semibold text-white hover:text-primary">
                    {o.title}
                  </Link>
                  <span className="text-sm text-[#E4E4E7]/90">{o.salary_text}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-[#E4E4E7]">Read the pay line before you compare two offers.</p>
          <div className="flex gap-2">
            <Link to="/resources/$slug" params={{ slug: "pay-line" }} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface-1 px-4 py-2.5 text-sm font-semibold text-white hover:bg-surface-3">
              How to read it
            </Link>
            <Link to="/offers" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47]">
              Browse roles <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

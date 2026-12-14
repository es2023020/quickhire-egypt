import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { RESOURCE_PAGES, resourceBySlug, resourcePath } from "@/content/resources";
import { siteUrl } from "@/lib/site";

export const Route = createFileRoute("/resources/$slug")({
  loader: ({ params }) => {
    const page = resourceBySlug(params.slug);
    if (!page) throw notFound();
    return { page };
  },
  head: ({ loaderData }) => {
    const page = loaderData?.page;
    if (!page) return { meta: [{ title: "Resource not found | QuickHire" }] };
    const url = siteUrl(resourcePath(page.slug));
    return {
      meta: [
        { title: page.title },
        { name: "description", content: page.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:title", content: page.title },
        { property: "og:description", content: page.description },
        { property: "og:image", content: siteUrl("/og-image.png") },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: page.title },
        { name: "twitter:image", content: siteUrl("/og-image.png") },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-white">That guide does not exist</h1>
      <p className="mt-2 text-sm text-[#E4E4E7]/80">Everything we have written is on the resources page.</p>
      <Link to="/resources" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
        All resources <ArrowRight className="size-4" />
      </Link>
    </div>
  ),
  component: ResourcePageView,
});

function ResourcePageView() {
  const { page } = Route.useLoaderData();
  const related = (page.related ?? []).map((s) => RESOURCE_PAGES.find((p) => p.slug === s)).filter(Boolean);
  return (
    <article className="bg-background text-foreground">
      <section className="relative overflow-hidden bg-hero py-16 md:py-24 border-b border-white/[0.06]">
        <div className="relative mx-auto max-w-3xl px-6 md:px-8 space-y-4">
          <Link to="/resources" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-primary">
            <ArrowLeft className="size-3.5" /> All resources
          </Link>
          <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white leading-tight">{page.h1}</h1>
          <p className="text-base text-[#E4E4E7]/90 leading-relaxed max-w-2xl">{page.lede}</p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 md:py-16 md:px-8 space-y-10">
        {page.sections.map((section) => (
          <div key={section.h2} className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">{section.h2}</h2>
            {section.paragraphs?.map((p) => (
              <p key={p.slice(0, 40)} className="text-[#E4E4E7]/90 leading-relaxed">
                {p}
              </p>
            ))}
            {section.list && (
              <ul className="space-y-2 pl-1">
                {section.list.map((item) => (
                  <li key={item.slice(0, 40)} className="flex gap-2 text-[#E4E4E7]/90 leading-relaxed">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/70" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
            {section.note && (
              <p className="rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm leading-relaxed text-[#E4E4E7]">
                {section.note}
              </p>
            )}
          </div>
        ))}

        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-[#E4E4E7]">Ready to put it to use?</p>
          <Link to="/offers" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47]">
            Browse live roles <ArrowRight className="size-4" />
          </Link>
        </div>

        {related.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Read next</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <Link key={r!.slug} to={resourcePath(r!.slug)} className="rounded-xl border border-white/[0.08] bg-surface-1 p-4 hover:border-primary/40">
                  <span className="text-sm font-semibold text-white">{r!.nav}</span>
                  <p className="mt-1 text-xs text-[#E4E4E7]/80">{r!.description}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </article>
  );
}

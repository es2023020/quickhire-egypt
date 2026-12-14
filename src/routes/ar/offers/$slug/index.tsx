import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Briefcase, Check, Languages, MapPin, Share2 } from "lucide-react";
import { getOfferBySlug } from "@/lib/offers.functions";
import { siteUrl } from "@/lib/site";
import { arabicRoleName, arabicRoleTitle } from "@/lib/ar-role-names";

const offerQO = (slug: string) =>
  queryOptions({
    queryKey: ["offer", slug],
    queryFn: () => getOfferBySlug({ data: { slug } }),
  });

export const Route = createFileRoute("/ar/offers/$slug/")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(offerQO(params.slug)),
  head: ({ params, loaderData }) => {
    const offer = loaderData as { title?: string; company?: string; location?: string } | undefined;
    const title = offer?.title ? arabicRoleTitle(offer) : "وظيفة | QuickHire";
    const description = offer?.title
      ? `${arabicRoleName(offer)} — ${offer.title} في ${offer.company}${offer.location ? ` (${offer.location})` : ""}. التفاصيل والتقديم على QuickHire.`
      : "تفاصيل الوظيفة على QuickHire.";
    const en = `/offers/${params.slug}`;
    const ar = `/ar/offers/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: siteUrl("/og-image.png") },
      ],
      links: [
        { rel: "canonical", href: siteUrl(ar) },
        { rel: "alternate", hrefLang: "ar-EG", href: siteUrl(ar) },
        { rel: "alternate", hrefLang: "en", href: siteUrl(en) },
        { rel: "alternate", hrefLang: "x-default", href: siteUrl(en) },
      ],
    };
  },
  component: ArOfferPage,
});

function ArOfferPage() {
  const { slug } = Route.useParams();
  const { data: offer } = useSuspenseQuery(offerQO(slug));
  if (!offer) return null;

  return (
    <div dir="rtl" lang="ar" className="bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-4 py-10 md:px-8 md:py-14 space-y-8">
        <Link to="/ar/offers" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
          <ArrowLeft className="size-4 rotate-180" /> رجوع لكل الوظائف
        </Link>

        <header className="rounded-3xl border border-white/[0.08] bg-surface-1 p-6 md:p-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-white/10 bg-surface-2 px-3 py-1 text-xs font-semibold text-zinc-300">
              {offer.category}
            </span>
            {offer.featured && (
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                مميزة
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl md:text-4xl font-bold text-white leading-snug">{offer.title}</h1>
          <div className="text-base text-zinc-400">{offer.company}</div>

          <div className="flex flex-wrap gap-2 text-sm">
            <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-zinc-200">
              <MapPin className="size-4 text-primary" /> {offer.location}
            </span>
            {offer.shift_type && (
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-zinc-200">
                <Briefcase className="size-4 text-primary" /> {offer.shift_type}
              </span>
            )}
            {offer.language && (
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-zinc-200">
                <Languages className="size-4 text-primary" /> {offer.language}
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-primary/25 bg-primary/10 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-primary">المرتب المعروض</div>
            <div className="mt-1 font-display text-xl md:text-2xl font-bold text-white">{offer.salary_text}</div>
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            الإعلان منشور زي ما الشركة كتبته. عناوين الأقسام بالعربي، والتفاصيل بكلام الشركة نفسه.
          </p>

          {offer.status === "on_hold" ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-300">
              التقديم متوقف مؤقتًا على الوظيفة دي لحد ما المقابلات تخلص.
            </div>
          ) : (
            <Link
              to="/ar/offers/$slug/apply"
              params={{ slug: offer.slug }}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47]"
            >
              قدّم على الوظيفة
            </Link>
          )}
        </header>

        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white">عن الوظيفة</h2>
          <p className="whitespace-pre-line text-sm leading-loose text-zinc-300">{offer.description}</p>
        </section>

        {offer.requirements?.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">متطلبات المتقدم</h2>
            <ul className="space-y-2 text-sm text-zinc-300">
              {offer.requirements.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <Check className="mt-1 size-4 shrink-0 text-primary" />
                  <span className="leading-loose">{r}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {offer.benefits?.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">المزايا</h2>
            <ul className="grid gap-2 text-sm text-zinc-300 sm:grid-cols-2">
              {offer.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2 rounded-xl border border-white/10 bg-surface-2 p-3">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="leading-relaxed">{b}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-2xl border border-white/10 bg-surface-2 p-6 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-primary">نصيحة</div>
          <p className="text-sm leading-loose text-zinc-300">
            سجّل الفويس نوت في مكان هادي، اتكلم طبيعي من ٤٥ لـ ٦٠ ثانية. الشركة بتسمع التسجيل بنفسها.
          </p>
        </section>

        <a
          href={`https://wa.me/?text=${encodeURIComponent(
            `${offer.title} في ${offer.company}\nالمرتب: ${offer.salary_text} (${offer.location})\n${siteUrl(`/ar/offers/${offer.slug}`)}`
          )}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface-3 px-5 py-3 text-sm font-bold text-white"
        >
          <Share2 className="size-4 text-primary" /> شارك الوظيفة على واتساب
        </a>
      </div>
    </div>
  );
}

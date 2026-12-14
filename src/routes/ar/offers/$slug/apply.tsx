import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getOfferBySlug } from "@/lib/offers.functions";
import { siteUrl } from "@/lib/site";
import { ApplyForm, type ApplyOffer } from "@/components/apply-form";

const offerQO = (slug: string) =>
  queryOptions({
    queryKey: ["offer", slug],
    queryFn: () => getOfferBySlug({ data: { slug } }),
  });

export const Route = createFileRoute("/ar/offers/$slug/apply")({
  loader: async ({ context, params }) => {
    const offer = await context.queryClient.ensureQueryData(offerQO(params.slug));
    if (!offer) throw notFound();
    return { offer };
  },
  notFoundComponent: () => (
    <div dir="rtl" lang="ar" className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-display text-3xl font-bold">الوظيفة دي مقفولة أو مش موجودة</h1>
      <p className="mt-3 text-muted-foreground">الإعلان ده مش بيستقبل طلبات دلوقتي. تقدر تقدم على وظائف تانية.</p>
      <a href="/ar/offers" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">شوف الوظائف المتاحة</a>
    </div>
  ),
  head: ({ params }) => {
    const title = "قدّم على الوظيفة | QuickHire";
    return {
      meta: [
        { title },
        { name: "robots", content: "noindex, follow" },
      ],
      links: [
        { rel: "canonical", href: siteUrl(`/ar/offers/${params.slug}/apply`) },
        { rel: "alternate", hrefLang: "ar-EG", href: siteUrl(`/ar/offers/${params.slug}/apply`) },
        { rel: "alternate", hrefLang: "en", href: siteUrl(`/offers/${params.slug}/apply`) },
      ],
    };
  },
  component: ApplyPageAr,
});

function ApplyPageAr() {
  const { slug } = Route.useParams();
  const { data: offer } = useSuspenseQuery(offerQO(slug));
  if (!offer) return null;
  return <ApplyForm offer={offer as ApplyOffer} locale="ar" />;
}

import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { JobHubView } from "@/components/job-hub-view";
import { hubBySlug, hubRoles } from "@/lib/job-hubs";
import { listOffers } from "@/lib/offers.functions";
import { siteUrl } from "@/lib/site";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export const Route = createFileRoute("/ar/jobs/$slug")({
  loader: ({ context, params }) => {
    // A hub that does not exist sends the reader to the Arabic job list: a 404
    // here would lose someone who mistyped or followed an old link.
    if (!hubBySlug(params.slug)) throw redirect({ href: "/ar/offers" });
    return context.queryClient.ensureQueryData(offersQO);
  },
  head: ({ params }) => {
    const hub = hubBySlug(params.slug);
    if (!hub) return { meta: [{ title: "وظائف | QuickHire" }] };
    const canonical = siteUrl(`/ar/jobs/${hub.slug}`);
    return {
      meta: [
        { title: hub.ar.title },
        { name: "description", content: hub.ar.description },
        { property: "og:type", content: "website" },
        { property: "og:locale", content: "ar_EG" },
        { property: "og:url", content: canonical },
        { property: "og:title", content: hub.ar.title },
        { property: "og:description", content: hub.ar.description },
      ],
      links: [
        { rel: "canonical", href: canonical },
        { rel: "alternate", hrefLang: "ar-EG", href: canonical },
        { rel: "alternate", hrefLang: "en", href: siteUrl(`/jobs/${hub.slug}`) },
        { rel: "alternate", hrefLang: "x-default", href: canonical },
      ],
    };
  },
  component: ArJobHub,
});

function ArJobHub() {
  const { slug } = Route.useParams();
  const { data: offers } = useSuspenseQuery(offersQO);
  const hub = hubBySlug(slug);
  if (!hub) return null;
  if (!hubRoles(hub, offers).length) return <NoRolesHere />;
  return <JobHubView slug={slug} lang="ar" roles={offers} />;
}

function NoRolesHere() {
  return (
    <div dir="rtl" className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">مفيش وظائف مفتوحة في المجموعة دي دلوقتي</h1>
      <p className="mt-3 text-muted-foreground">
        الصفحة دي بتتفتح أول ما وظيفة تنشر في المجموعة دي. لحد ساعتها، شوف كل الوظائف المفتوحة.
      </p>
      <Link to="/ar/offers" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
        كل الوظائف المفتوحة
      </Link>
    </div>
  );
}

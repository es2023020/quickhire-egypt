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

/**
 * The English half of a hub page. The server has already answered with the same
 * copy and the same roles; this is the app taking over after hydration.
 */
export const Route = createFileRoute("/jobs/$slug")({
  loader: ({ context, params }) => {
    // An unknown hub goes to the board: a 404 here would lose someone who
    // followed an old link or mistyped.
    if (!hubBySlug(params.slug)) throw redirect({ href: "/offers" });
    return context.queryClient.ensureQueryData(offersQO);
  },
  head: ({ params }) => {
    const hub = hubBySlug(params.slug);
    if (!hub) return { meta: [{ title: "Jobs | QuickHire Egypt" }] };
    const canonical = siteUrl(`/jobs/${hub.slug}`);
    return {
      meta: [
        { title: hub.en.title },
        { name: "description", content: hub.en.description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:title", content: hub.en.title },
        { property: "og:description", content: hub.en.description },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        { rel: "canonical", href: canonical },
        { rel: "alternate", hrefLang: "en", href: canonical },
        { rel: "alternate", hrefLang: "ar-EG", href: siteUrl(`/ar/jobs/${hub.slug}`) },
        { rel: "alternate", hrefLang: "x-default", href: siteUrl(`/ar/jobs/${hub.slug}`) },
      ],
    };
  },
  component: JobHubPage,
});

function JobHubPage() {
  const { slug } = Route.useParams();
  const { data: offers } = useSuspenseQuery(offersQO);
  const hub = hubBySlug(slug);
  if (!hub) return null;
  if (!hubRoles(hub, offers).length) return <NoRolesHere />;
  return <JobHubView slug={slug} lang="en" roles={offers} />;
}

/** The same message the server's 404 carries, so hydration does not contradict it. */
function NoRolesHere() {
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">No open roles in this group right now</h1>
      <p className="mt-3 text-muted-foreground">
        This page opens the moment a role is published in this group. Until then, the full board is the place to look.
      </p>
      <Link to="/offers" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
        Browse every open role
      </Link>
    </div>
  );
}

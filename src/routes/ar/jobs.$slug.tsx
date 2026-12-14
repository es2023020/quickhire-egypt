import { createFileRoute, redirect } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArPageView } from "@/components/ar-page-view";
import { AR_PAGES } from "@/lib/ar-copy";
import { listOffers } from "@/lib/offers.functions";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export const Route = createFileRoute("/ar/jobs/$slug")({
  loader: ({ context, params }) => {
    // A hub that does not exist sends the reader to the Arabic job list: a 404
    // here would lose someone who mistyped or followed an old link.
    if (!AR_PAGES[`/ar/jobs/${params.slug}`]) throw redirect({ href: "/ar/offers" });
    return context.queryClient.ensureQueryData(offersQO);
  },
  component: ArJobHub,
});

function ArJobHub() {
  const { slug } = Route.useParams();
  const path = `/ar/jobs/${slug}`;
  const { data: offers } = useSuspenseQuery(offersQO);
  const live = offers.filter((o) => (o as { status?: string }).status !== "on_hold");
  return <ArPageView path={path} roles={live} />;
}

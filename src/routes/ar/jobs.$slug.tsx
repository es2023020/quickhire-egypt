import { createFileRoute, notFound } from "@tanstack/react-router";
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
    if (!AR_PAGES[`/ar/jobs/${params.slug}`]) throw notFound();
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

import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArPageView } from "@/components/ar-page-view";
import { listOffers } from "@/lib/offers.functions";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export const Route = createFileRoute("/ar/offers/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(offersQO),
  component: ArOffers,
});

function ArOffers() {
  const { data: offers } = useSuspenseQuery(offersQO);
  const live = offers.filter((o) => (o as { status?: string }).status !== "on_hold");
  return <ArPageView path="/ar/offers" roles={live} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { ArPageView } from "@/components/ar-page-view";

export const Route = createFileRoute("/ar/prep")({
  component: () => <ArPageView path="/ar/prep" />,
});

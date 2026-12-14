import { createFileRoute } from "@tanstack/react-router";
import { ArPageView } from "@/components/ar-page-view";

export const Route = createFileRoute("/ar/salaries")({
  component: () => <ArPageView path="/ar/salaries" />,
});

import { createFileRoute, redirect } from "@tanstack/react-router";
import { decodeIdFromUrl } from "@/lib/short-links";

/**
 * The short form of a candidate dossier link: /r/<22>.<code>
 *
 * It exists only to make the link a person pastes into WhatsApp short. It
 * resolves to the real dossier, which keeps its own route and its own code
 * check, so nothing about access changes here.
 */
export const Route = createFileRoute("/r/$token")({
  beforeLoad: ({ params }) => {
    const [encoded, code] = String(params.token || "").split(".");
    const id = encoded ? decodeIdFromUrl(encoded) : null;
    if (!id) throw redirect({ href: "/offers" });
    throw redirect({ href: `/c/${id}${code ? `?code=${encodeURIComponent(code)}` : ""}` });
  },
  component: () => null,
});

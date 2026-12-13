/**
 * The one place the site's canonical origin is set.
 *
 * Order of precedence:
 *  1. VITE_SITE_ORIGIN, set in Vercel env when the real domain is live
 *     (for example https://quickhire-eg.com). One variable, then redeploy.
 *  2. The origin the page is actually being served from, so the site is always
 *     self-referential and correct on vercel.app today and on the custom domain
 *     the moment it resolves.
 *  3. The known production origin, for any non-browser context.
 *
 * Canonicals, Open Graph, Twitter cards, structured data and every absolute
 * link in the app read from here. Nothing else should hardcode a host.
 */
const FALLBACK_ORIGIN = "https://quickhire-egypt.vercel.app";

const configured =
  typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_SITE_ORIGIN
    ? String(import.meta.env.VITE_SITE_ORIGIN).replace(/\/+$/, "")
    : "";

export const SITE_ORIGIN =
  configured || (typeof window !== "undefined" && window.location?.origin ? window.location.origin : FALLBACK_ORIGIN);

/** Absolute URL for a path on this site. Pass "/offers" and get origin + "/offers". */
export function siteUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_ORIGIN}${clean === "/" ? "/" : clean}`;
}

export const SITE_NAME = "QuickHire Egypt";
export const SITE_OG_IMAGE = "/og-image.png";

import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * robots.txt served from the request's own host (or SITE_ORIGIN once the real
 * domain is live), so the Sitemap line is never pointing at the wrong origin
 * after a domain move. Replaces the static public/robots.txt.
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  const configured = process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN;
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host =
    (req.headers["x-forwarded-host"] as string) ||
    (req.headers.host as string) ||
    "quickhire-egypt.vercel.app";
  const origin = configured ? configured.replace(/\/+$/, "") : `${proto}://${host}`;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
  res.status(200).send(`User-agent: *
Allow: /

Disallow: /admin/
Disallow: /auth
Disallow: /api/
Disallow: /c/
Disallow: /track
Disallow: /offers/*/apply

Sitemap: ${origin}/sitemap.xml
`);
}

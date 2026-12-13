import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

const STATIC_PAGES = [
  { loc: "/", changefreq: "daily", priority: "1.0" },
  { loc: "/offers", changefreq: "hourly", priority: "0.9" },
  { loc: "/how-it-works", changefreq: "monthly", priority: "0.7" },
  { loc: "/prep", changefreq: "monthly", priority: "0.6" },
  { loc: "/referrals", changefreq: "monthly", priority: "0.6" },
  { loc: "/employer", changefreq: "monthly", priority: "0.7" },
];

function escapeXml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Sitemap built from the live offers table on every request, so a role appears
 * the moment it goes live and disappears the moment it is closed or archived.
 * The origin comes from the request, so a move to a custom domain needs no edit.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const configured = process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN;
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host =
    (req.headers["x-forwarded-host"] as string) ||
    (req.headers.host as string) ||
    "quickhire-egypt.vercel.app";
  const origin = configured ? configured.replace(/\/+$/, "") : `${proto}://${host}`;

  try {
    const supabaseUrl =
      process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "https://nwkztzuwmrceixlnkuui.supabase.co";
    const supabaseKey =
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      "";

    let offerUrls: { loc: string; lastmod: string; priority: string }[] = [];

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
      const { data: offers, error } = await supabase
        .from("offers")
        .select("slug, status, updated_at, created_at")
        .in("status", ["active", "on_hold"])
        .order("created_at", { ascending: false })
        .limit(5000);

      if (error) console.error("[sitemap] offers query failed:", error.message);
      offerUrls = (offers ?? [])
        .filter((o: { slug?: string | null }) => Boolean(o.slug))
        .map((offer: { slug: string; updated_at?: string | null; created_at?: string | null }) => ({
          loc: `/offers/${escapeXml(offer.slug)}`,
          lastmod: (offer.updated_at || offer.created_at || new Date().toISOString()).split("T")[0],
          priority: "0.9",
        }));
    }

    const today = new Date().toISOString().split("T")[0];

    const staticEntries = STATIC_PAGES.map(
      (p) => `  <url>
    <loc>${origin}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    );

    const offerEntries = offerUrls.map(
      (o) => `  <url>
    <loc>${origin}${o.loc}</loc>
    <lastmod>${o.lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${o.priority}</priority>
  </url>`
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticEntries, ...offerEntries].join("\n")}
</urlset>`;

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=1800, stale-while-revalidate=3600");
    res.status(200).send(xml);
  } catch (err) {
    console.error("[sitemap] failed:", err);
    res.status(500).send("Sitemap temporarily unavailable.");
  }
}

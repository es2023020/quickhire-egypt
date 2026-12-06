import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

const DOMAIN = "https://quickhire-egypt.vercel.app";

const STATIC_PAGES = [
  { loc: "/", changefreq: "weekly", priority: "1.0" },
  { loc: "/offers", changefreq: "daily", priority: "0.9" },
  { loc: "/how-it-works", changefreq: "monthly", priority: "0.8" },
  { loc: "/prep", changefreq: "weekly", priority: "0.8" },
  { loc: "/referrals", changefreq: "weekly", priority: "0.7" },
  { loc: "/track", changefreq: "daily", priority: "0.7" },
  { loc: "/employer", changefreq: "monthly", priority: "0.8" },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      "";

    let offerUrls: { loc: string; lastmod: string; priority: string }[] = [];

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data: offers } = await supabase
        .from("offers")
        .select("slug, updated_at, created_at, is_active")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (offers && offers.length > 0) {
        offerUrls = offers.map((offer) => ({
          loc: `/offers/${escapeXml(offer.slug)}`,
          lastmod: (offer.updated_at || offer.created_at || new Date().toISOString()).split("T")[0],
          priority: "0.9",
        }));
      }
    }

    const today = new Date().toISOString().split("T")[0];

    const staticEntries = STATIC_PAGES.map(
      (p) => `
  <url>
    <loc>${DOMAIN}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    ).join("");

    const offerEntries = offerUrls
      .map(
        (o) => `
  <url>
    <loc>${DOMAIN}${o.loc}</loc>
    <lastmod>${o.lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${o.priority}</priority>
  </url>`
      )
      .join("");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${staticEntries}${offerEntries}
</urlset>`;

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(xml);
  } catch (err) {
    console.error("Sitemap generation error:", err);
    res.status(500).send("Failed to generate sitemap");
  }
}

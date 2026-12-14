import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

// ─── newsletter issues: generated from src/content/newsletter/issues.json, do not edit here ───
const NEWSLETTER_ISSUE_DATA: any[] = [
  {
    "number": 1,
    "slug": "issue-01",
    "publishedAt": "2026-12-13",
    "title": "The number on the listing is not the number in your bank",
    "dek": "Gross, net and \"up to\", explained in two minutes. Plus five roles paying what they say they pay.",
    "subject": "The number on the listing is not the number in your bank",
    "preheader": "Five roles this week, and two minutes on reading a salary properly.",
    "opening": [
      {
        "type": "p",
        "text": "This is the first issue, so here is what this is: every Sunday, one short letter with the roles worth your time this week and one thing about this market that nobody explains to you."
      },
      {
        "type": "p",
        "text": "Today's thing is money. Look at the pay line on any call centre listing in Egypt and you meet three different languages: \"up to 20,000\", \"12,000 plus commission\", \"18,000 gross\". They look like the same kind of number. They are not. One is a ceiling you may never reach, one is a base that grows with your sales, and one is a figure your deductions come out of."
      },
      {
        "type": "p",
        "text": "Compare them as written and you are picking the loudest number, not the best job. So: five roles below, with the pay copied exactly as the employer gave it. Then two minutes on how to read it."
      }
    ],
    "rolesIntro": "Open on the site this week. The pay line is the employer's own wording. Where they did not say net or gross, we did not guess.",
    "roles": [
      {
        "title": "Customer care representative, Dutch (bilingual)",
        "employer": "Top BPO Multinational",
        "location": "Cairo, Maadi",
        "pay": "EGP 63,394 per month, gross",
        "note": "The highest pay on the site right now. Dutch speakers are rare in Cairo, and the number says so.",
        "offerSlug": "customer-care-representative-dutch-bilingual"
      },
      {
        "title": "Customer care representative, German (bilingual)",
        "employer": "Top BPO Multinational",
        "location": "Cairo, Maadi",
        "pay": "EGP 48,500 per month, gross",
        "note": "German, same city, about 15,000 less than the Dutch role. Languages are priced by how many people have them.",
        "offerSlug": "customer-care-representative-german-bilingual"
      },
      {
        "title": "Customer care representative, English",
        "employer": "Global Outsourcing Leader",
        "location": "Cairo, Maadi",
        "pay": "EGP 16,000 per month, net",
        "note": "Net, not gross. Do not compare it with the two above until you have read the next section.",
        "offerSlug": "customer-care-representative-english-3"
      },
      {
        "title": "Back office representative, English (chat, email and outbound calls)",
        "employer": "Confidential Company",
        "location": "Cairo, Heliopolis",
        "pay": "EGP 15,200 per month, net",
        "note": "Mostly typing, not talking. If your written English is better than your spoken English, this is the door to walk through.",
        "offerSlug": "back-office-representative-english-chat-email-and-outbound-calls"
      },
      {
        "title": "Telesales agent, English (US accounts)",
        "employer": "Confidential Company",
        "location": "Cairo, Nasr City",
        "pay": "EGP 12,000 per month, plus commission",
        "note": "The smallest base here, and the commission is the real job. Ask what the average commission was for the last three months.",
        "offerSlug": "telesales-agent-english-us-accounts"
      }
    ],
    "useful": {
      "heading": "Gross, net, and the question that settles it",
      "blocks": [
        {
          "type": "p",
          "text": "Gross (إجمالي) is the number before anything is taken out. Net (صافي) is the number that reaches your bank account. The gap between them is income tax and your share of social insurance. It is not a trick, and it is not small."
        },
        {
          "type": "p",
          "text": "So a 20,000 gross offer and a 16,000 net offer can be much closer than they look, and sometimes the net one is the better offer. You cannot know until both numbers are in the same language."
        },
        {
          "type": "h3",
          "text": "Three questions for the first call"
        },
        {
          "type": "ul",
          "items": [
            "\"Is that figure gross or net?\" Ask early. A recruiter who cannot answer is telling you something too.",
            "\"What is the expected net for a full month, with no overtime and no commission?\" That is the number you budget with, not the headline.",
            "\"Is the shift allowance inside that figure or on top of it?\" Accounts that run nights and weekends often pay an allowance for it. Inside and on top are different offers."
          ]
        },
        {
          "type": "p",
          "text": "\"Up to\" is the fourth language. It means the top of a band, and new hires usually start below the top. Ask where in the band you would start, and what moves you up."
        },
        {
          "type": "callout",
          "text": "One rule to keep: never compare a gross number with a net number. Convert first, then decide. If an employer will not say which one they quoted, treat it as gross."
        }
      ]
    },
    "closing": [
      {
        "type": "p",
        "text": "Next Sunday: how to spot a fake recruiter in under a minute, and the three requests that should end the conversation."
      },
      {
        "type": "p",
        "text": "One thing before you go. Apply to one role today rather than five on Thursday. The person listening to your voice note can hear the difference between someone who wants this job and someone who wants any job."
      }
    ]
  }
];
// ─── end newsletter issues ───

const STATIC_PAGES = [
  { loc: "/", changefreq: "daily", priority: "1.0" },
  { loc: "/offers", changefreq: "hourly", priority: "0.9" },
  { loc: "/how-it-works", changefreq: "monthly", priority: "0.7" },
  { loc: "/prep", changefreq: "monthly", priority: "0.6" },
  { loc: "/referrals", changefreq: "monthly", priority: "0.6" },
  { loc: "/employer", changefreq: "monthly", priority: "0.7" },
  { loc: "/newsletter", changefreq: "weekly", priority: "0.7" },
  { loc: "/about", changefreq: "monthly", priority: "0.6", ar: "/ar/about" },
  { loc: "/contact", changefreq: "monthly", priority: "0.5", ar: "/ar/contact" },
  { loc: "/resources", changefreq: "monthly", priority: "0.8" },
  { loc: "/salaries", changefreq: "daily", priority: "0.9", ar: "/ar/salaries" },
  { loc: "/resources/voice-note", changefreq: "monthly", priority: "0.8" },
  { loc: "/resources/voice-test", changefreq: "monthly", priority: "0.8" },
  { loc: "/resources/pay-line", changefreq: "monthly", priority: "0.8" },
  { loc: "/resources/advert-words", changefreq: "monthly", priority: "0.8" },
];

/** Every published issue, from the same file the pages and the email build read. */
const NEWSLETTER_ISSUES = (NEWSLETTER_ISSUE_DATA as { slug: string; publishedAt: string }[]).map((issue) => ({
  loc: `/newsletter/${escapeXml(issue.slug)}`,
  lastmod: issue.publishedAt,
}));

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

    // Arabic pages, each with the English twin it alternates with. Both were
    // checked with curl: 200, Arabic title, lang="ar" dir="rtl", Arabic copy in
    // the first HTML.
    const arabicPairs: { loc: string; en: string; lastmod?: string; xDefault?: string }[] = [
      { loc: "/ar", en: "/" },
      { loc: "/ar/offers", en: "/offers" },
      // The three hubs and the salary page point at the English job list: it is
      // the closest page that exists in English, and a pair needs both sides.
      { loc: "/ar/jobs/call-center-english", en: "/offers" },
      { loc: "/ar/jobs/call-center-languages", en: "/offers" },
      { loc: "/ar/jobs/telesales", en: "/offers" },
      { loc: "/ar/salaries", en: "/offers" },
      { loc: "/ar/about", en: "/about" },
      { loc: "/ar/contact", en: "/contact" },
      { loc: "/ar/resources", en: "/resources" },
      { loc: "/ar/prep", en: "/prep" },
    ];
    // Every open role also gets an Arabic twin, paired with its English page.
    const arRolePairs = offerUrls.map((o) => ({
      loc: `/ar${o.loc}`,
      en: o.loc,
      lastmod: o.lastmod,
      // A role page's x-default is its English page, the same pair its own head declares.
      xDefault: o.loc,
    }));
    for (const pair of arRolePairs) arabicPairs.push(pair);

    const arabicEntries = arabicPairs.map(
      (p) => `  <url>
    <loc>${origin}${p.loc}</loc>
    <lastmod>${p.lastmod || today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <xhtml:link rel="alternate" hreflang="ar-EG" href="${origin}${p.loc}" />
    <xhtml:link rel="alternate" hreflang="en" href="${origin}${p.en}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${p.xDefault || p.loc}" />
  </url>`
    );


    // The English home and job list are served from the static shell, so their
    // link back to the Arabic twin lives here, where it cannot be lost: the
    // sitemap declares the pair from both sides.
    const englishTwins: Record<string, string> = { "/": "/ar", "/offers": "/ar/offers" };
    const staticEntries = STATIC_PAGES.map((p) => {
      const ar = englishTwins[p.loc];
      const alternates = ar
        ? `
    <xhtml:link rel="alternate" hreflang="en" href="${origin}${p.loc}" />
    <xhtml:link rel="alternate" hreflang="ar-EG" href="${origin}${ar}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${ar}" />`
        : "";
      return `  <url>
    <loc>${origin}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>${alternates}
  </url>`;
    });

    const newsletterEntries = NEWSLETTER_ISSUES.map(
      (issue) => `  <url>
    <loc>${origin}${issue.loc}</loc>
    <lastmod>${issue.lastmod}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.6</priority>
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
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...staticEntries, ...arabicEntries, ...newsletterEntries, ...offerEntries].join("\n")}
</urlset>`;

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=1800, stale-while-revalidate=3600");
    res.status(200).send(xml);
  } catch (err) {
    console.error("[sitemap] failed:", err);
    res.status(500).send("Sitemap temporarily unavailable.");
  }
}

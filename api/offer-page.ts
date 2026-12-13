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

export const config = {
  runtime: "nodejs",
};

/**
 * Server-renders the head of a public role page so crawlers get real HTML:
 * title, description, canonical, Open Graph, Twitter card and JobPosting
 * structured data, all before any JavaScript runs. The SPA then hydrates on top.
 *
 * Rewritten from /offers/:slug in vercel.json. Unknown or closed roles get a
 * real 404 so dead listings drop out of search results instead of looking alive.
 */

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://nwkztzuwmrceixlnkuui.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function requestOrigin(req: VercelRequest): string {
  // Set SITE_ORIGIN once the real domain is live; otherwise the request's own host,
  // so structured data is always absolute and always self-referential.
  const configured = process.env.SITE_ORIGIN || process.env.VITE_SITE_ORIGIN;
  if (configured) return configured.replace(/\/+$/, "");
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host =
    (req.headers["x-forwarded-host"] as string) ||
    (req.headers.host as string) ||
    "quickhire-egypt.vercel.app";
  return `${proto}://${host}`;
}

function trimTo(value: string, max: number): string {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** "EGP 18,000 to 20,000 per month, gross" -> {min,max,unit} for baseSalary. */
function parseSalary(text: string | null | undefined): { min?: number; max?: number; unit: string } | null {
  if (!text) return null;
  const raw = String(text);
  if (/discuss|negotiable|tbd/i.test(raw)) return null;
  const numbers = (raw.match(/\d[\d,.]*/g) || [])
    .map((n) => Number(n.replace(/[,.]/g, "")))
    .filter((n) => Number.isFinite(n) && n >= 100);
  if (!numbers.length) return null;
  const unit = /hour|hr/i.test(raw)
    ? "HOUR"
    : /day/i.test(raw)
    ? "DAY"
    : /week/i.test(raw)
    ? "WEEK"
    : /year|annual/i.test(raw)
    ? "YEAR"
    : "MONTH";
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  return numbers.length > 1 ? { min, max, unit } : { min, unit };
}

type OfferRow = {
  id: string;
  slug: string;
  title: string;
  company: string | null;
  location: string | null;
  salary_text: string | null;
  category: string | null;
  language: string | null;
  summary: string | null;
  description: string | null;
  requirements: unknown;
  created_at: string | null;
  updated_at: string | null;
  status: string | null;
};

function buildJobPosting(offer: OfferRow, origin: string, canonical: string) {
  const salary = parseSalary(offer.salary_text);
  const requirements = Array.isArray(offer.requirements)
    ? (offer.requirements as string[]).filter(Boolean)
    : typeof offer.requirements === "string"
    ? String(offer.requirements).split("\n").filter(Boolean)
    : [];

  const descriptionParts = [
    `<p>${escapeHtml(offer.summary || `${offer.title} at ${offer.company || "a QuickHire employer"}.`)}</p>`,
    offer.description ? `<p>${escapeHtml(offer.description)}</p>` : "",
    requirements.length
      ? `<ul>${requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>`
      : "",
    `<p>Apply on QuickHire Egypt with your CV and a 60-second voice note. The hiring team at ${escapeHtml(
      offer.company || "the employer"
    )} listens to the recording and decides.</p>`,
  ].filter(Boolean);

  const isRemote = /remote|work from home|wfh/i.test(`${offer.location || ""} ${offer.title || ""}`);

  const postedAt = offer.created_at ? new Date(offer.created_at) : new Date();
  const validThrough = new Date(postedAt.getTime() + 60 * 24 * 60 * 60 * 1000);

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: trimTo(offer.title, 110),
    description: descriptionParts.join(""),
    identifier: {
      "@type": "PropertyValue",
      name: "QuickHire Egypt",
      value: offer.id,
    },
    datePosted: postedAt.toISOString().slice(0, 10),
    validThrough: validThrough.toISOString(),
    employmentType: "FULL_TIME",
    directApply: true,
    url: canonical,
    hiringOrganization: {
      "@type": "Organization",
      name: offer.company || "QuickHire Egypt employer",
      sameAs: origin,
      logo: `${origin}/quickhire-logo.png`,
    },
    ...(isRemote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "Egypt" },
        }
      : {}),
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: offer.location || "Cairo",
        addressLocality: "Cairo",
        addressRegion: "Cairo Governorate",
        addressCountry: "EG",
      },
    },
    ...(salary
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "EGP",
            value: {
              "@type": "QuantitativeValue",
              ...(salary.min != null ? { minValue: salary.min } : {}),
              ...(salary.max != null ? { maxValue: salary.max } : { value: salary.min }),
              unitText: salary.unit,
            },
          },
        }
      : {}),
    industry: offer.category || "Customer Service",
    occupationalCategory: offer.category || "Customer Service",
    ...(offer.language ? { skills: `${offer.language} language proficiency` } : {}),
  };
}

function replaceMeta(html: string, head: string): string {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta[^>]+name="description"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="keywords"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta[^>]+property="og:[^"]+"[^>]*>/gi, "")
    .replace(/<meta[^>]+name="twitter:[^"]+"[^>]*>/gi, "");
  out = out.replace(/<\/head>/i, `${head}\n  </head>`);
  return out;
}

async function baseHtml(origin: string): Promise<string> {
  const res = await fetch(`${origin}/index.html`, { headers: { "cache-control": "no-cache" } });
  if (!res.ok) throw new Error(`index.html ${res.status}`);
  return res.text();
}

const STATIC_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Sales & Call Center Jobs in Egypt | QuickHire",
    description:
      "Apply once with your CV and a 60-second voice note. The hiring team listens and decides. Sales, call centre and support roles across Egypt.",
  },
  "/offers": {
    title: "Live Sales & Call Center Jobs in Egypt | QuickHire",
    description:
      "Browse verified sales, call center and support openings in Cairo, Giza and remote. Apply in minutes with your CV and a voice note.",
  },
  "/how-it-works": {
    title: "How QuickHire Works: Apply Once, Get Hired",
    description:
      "One application, your CV and a voice note. Here is exactly what happens after you apply, and how the hiring team reaches you.",
  },
  "/employer": {
    title: "Hire Sales & Call Center Staff in Egypt | QuickHire",
    description:
      "Post a role free, hear every candidate's voice note, and pay a fixed fee only when you hire. Scoped pipeline and simple billing.",
  },
  "/privacy": {
    title: "Privacy Policy & Terms | QuickHire Egypt",
    description:
      "What QuickHire collects, how your CV and voice recording are stored, who can see them, and how to ask for deletion.",
  },
  "/referrals": {
    title: "Referral Program: Earn Cash for Referrals | QuickHire",
    description:
      "Share a role, and earn a cash bounty when your friend is hired. How the program works and how you get paid.",
  },
  "/prep": {
    title: "Free Interview Prep for Sales & Support Jobs | QuickHire",
    description:
      "Practice scripts, English fluency drills and interview scenarios for Egyptian sales and call centre roles.",
  },
  "/newsletter": {
    title: "The QuickHire Letter: weekly sales and call centre jobs in Egypt",
    description:
      "One short letter every Sunday: the sales and call centre roles worth applying to in Egypt, with the pay copied exactly as the employer gave it.",
  },
};

function notFoundPage(origin: string, slug: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Role closed or not found | QuickHire Egypt</title>
<link rel="canonical" href="${origin}/offers" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><h1 style="font-size:28px;margin:0 0 12px">This role is closed or no longer available</h1>
<p style="color:#a1a1aa;max-width:32rem;margin:0 auto 24px">The listing you followed, ${escapeHtml(
    slug
  )}, is not accepting applications. Other roles are open right now.</p>
<a href="/offers" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">Browse open roles</a></div>
</body></html>`;
}

type NewsletterIssueRow = {
  number: number;
  slug: string;
  publishedAt: string;
  title: string;
  dek: string;
  roles: { title: string; employer: string; location: string; pay: string }[];
};

const NEWSLETTER_ISSUES = NEWSLETTER_ISSUE_DATA as unknown as NewsletterIssueRow[];

function issueNotFoundPage(origin: string, slug: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Issue not found | QuickHire Egypt</title>
<link rel="canonical" href="${origin}/newsletter" />
</head><body style="margin:0;background:#08090b;color:#e4e4e7;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><h1 style="font-size:28px;margin:0 0 12px">That issue does not exist</h1>
<p style="color:#a1a1aa;max-width:32rem;margin:0 auto 24px">${escapeHtml(
    slug
  )} is not one of the published issues. Every issue we have sent is in the archive.</p>
<a href="/newsletter" style="display:inline-block;background:#b6ff2e;color:#08090b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none">Open the archive</a></div>
</body></html>`;
}

function buildIssueHead(issue: NewsletterIssueRow, origin: string, canonical: string): string {
  const image = `${origin}/og-image.png`;
  const description = trimTo(issue.dek, 155);
  const number = String(issue.number).padStart(2, "0");
  const blogPosting = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: issue.title,
    description,
    datePublished: `${issue.publishedAt}T06:00:00+02:00`,
    dateModified: `${issue.publishedAt}T06:00:00+02:00`,
    url: canonical,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    isPartOf: {
      "@type": "Periodical",
      name: "The QuickHire Letter",
      url: `${origin}/newsletter`,
    },
    issueNumber: number,
    inLanguage: "en",
    author: { "@type": "Organization", name: "QuickHire Egypt", url: origin },
    publisher: {
      "@type": "Organization",
      name: "QuickHire Egypt",
      url: origin,
      logo: { "@type": "ImageObject", url: `${origin}/quickhire-logo.png` },
    },
    about: issue.roles.map((role) => ({
      "@type": "JobPosting",
      title: role.title,
      hiringOrganization: { "@type": "Organization", name: role.employer },
      jobLocation: { "@type": "Place", address: role.location },
    })),
  };

  return `    <title>${escapeHtml(`Issue ${number}: ${issue.title} | QuickHire Letter`)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(issue.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="article:published_time" content="${escapeHtml(issue.publishedAt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(issue.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${JSON.stringify(blogPosting).replace(/</g, "\\u003c")}</script>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = requestOrigin(req);
  const slug = String((req.query?.slug as string) || "").trim();

  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");

  const requestedPath = String((req.query?.path as string) || "").trim();
  const issueSlug = String((req.query?.issue as string) || "").trim();

  // Newsletter issues: /newsletter/:slug is rewritten here with ?issue=:slug, so the
  // crawler gets real head tags (and BlogPosting data) without a new serverless
  // function. All twelve are spoken for; this rides on the one that already renders
  // every public page.
  if (issueSlug) {
    const issue = NEWSLETTER_ISSUES.find((i) => i.slug === issueSlug);
    if (!issue) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(issueNotFoundPage(origin, issueSlug));
      return;
    }
    const canonical = `${origin}/newsletter/${issue.slug}`;
    try {
      const html = await baseHtml(origin);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(html, buildIssueHead(issue, origin, canonical)));
    } catch (err) {
      console.error("[offer-page] issue base html failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  if (!slug) {
    const meta = STATIC_META[requestedPath || "/"];
    if (!meta) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(notFoundPage(origin, "this page"));
      return;
    }
    const canonical = `${origin}${requestedPath === "/" ? "/" : requestedPath}`;
    const image = `${origin}/og-image.png`;
    const staticHead = `    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
    <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;
    try {
      const html = await baseHtml(origin);
      res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(replaceMeta(html, staticHead));
    } catch (err) {
      console.error("[offer-page] static base html failed:", err);
      res.status(500).send("Temporarily unavailable.");
    }
    return;
  }

  let offer: OfferRow | null = null;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("offers")
      .select(
        "id, slug, title, company, location, salary_text, category, language, summary, description, requirements, created_at, updated_at, status"
      )
      .eq("slug", slug)
      .in("status", ["active", "on_hold"])
      .maybeSingle();
    offer = (data as OfferRow) || null;
  } catch (err) {
    console.error("[offer-page] offer lookup failed:", err);
  }

  if (!offer) {
    res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(notFoundPage(origin, slug));
    return;
  }

  const canonical = `${origin}/offers/${offer.slug}`;
  // Keep the role name whole: a truncated title reads like a broken listing.
  const withSuffix = `${offer.title} | QuickHire`;
  const title = withSuffix.length <= 60 ? withSuffix : offer.title;
  const description = trimTo(
    offer.summary ||
      `${offer.title} at ${offer.company || "a QuickHire employer"} in ${
        offer.location || "Egypt"
      }. Apply with your CV and a 60-second voice note; the hiring team listens and decides.`,
    155
  );
  const image = `${origin}/og-image.png`;
  const jobPosting = buildJobPosting(offer, origin, canonical);

  const head = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="QuickHire Egypt" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(offer.title)} at ${escapeHtml(offer.company || "QuickHire")}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(`${offer.title} at ${offer.company || "QuickHire Egypt"}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(offer.title)} at ${escapeHtml(offer.company || "QuickHire")}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${JSON.stringify(jobPosting).replace(/</g, "\\u003c")}</script>`;

  try {
    const html = await baseHtml(origin);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(replaceMeta(html, head));
  } catch (err) {
    console.error("[offer-page] base html failed:", err);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(
      `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />\n${head}\n</head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`
    );
  }
}

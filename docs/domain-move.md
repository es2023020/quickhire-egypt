# Moving QuickHire to quickhire-eg.com

The site's canonical origin lives in one place. Nothing else hardcodes a host.

- **App** (canonicals, Open Graph, Twitter cards, structured data, share links):
  `src/lib/site.ts`. It reads `VITE_SITE_ORIGIN` and otherwise uses the origin the
  page is served from, so the site is always self-referential.
- **Serverless functions** (`/offers/:slug` prerender, `/sitemap.xml`): read
  `SITE_ORIGIN` (or `VITE_SITE_ORIGIN`) and otherwise use the request's own host.

## What to set when the domain is live

In Vercel → Project → Settings → Environment Variables, for Production:

| Name | Value |
| --- | --- |
| `VITE_SITE_ORIGIN` | `https://quickhire-eg.com` |
| `SITE_ORIGIN` | `https://quickhire-eg.com` |

Then redeploy. Every canonical, Open Graph URL, structured-data URL and sitemap
entry switches in one go. Nothing else needs editing.

Do not set these until `quickhire-eg.com` resolves and serves the site. A
canonical pointing at a domain that is not live will deindex the site.

## The redirect from the old origin

A host-to-host redirect is not a `vercel.json` path rule. Two ways to do it,
both in Vercel:

1. **Domain-level redirect (simplest).** Project → Settings → Domains → add
   `quickhire-eg.com`, then on the old `quickhire-egypt.vercel.app` domain choose
   "Redirect to another domain" and point it at `quickhire-eg.com`. Vercel keeps
   the path, so every shared or indexed URL lands on the same page.
2. **Repo-level rule (if he prefers it in git).** Add this as the first entry of
   `redirects` in `vercel.json` once the new domain is live:

   ```json
   {
     "source": "/(.*)",
     "has": [{ "type": "host", "value": "quickhire-egypt.vercel.app" }],
     "destination": "https://quickhire-eg.com/$1",
     "permanent": true
   }
   ```

   It is intentionally not in the file yet: enabling it before the domain
   resolves would redirect the live site to a dead host.

Path-level redirects for renamed roles already live in `vercel.json` under
`redirects`, and they are unaffected by the host move.

## What he has to do himself

1. Buy the domain and add it in Vercel → Project → Settings → Domains.
2. At the registrar, point the domain at Vercel: either the two `A` records
   Vercel shows for the apex, or `CNAME` for `www` to `cname.vercel-dns.com`.
   Vercel's Domains screen lists the exact values for his account.
3. Set the two environment variables above and redeploy.
4. Turn on the old-domain redirect (option 1 above).
5. Google Search Console: add `quickhire-eg.com` as a property, verify it with
   the DNS TXT record Vercel/registrar shows, submit
   `https://quickhire-eg.com/sitemap.xml`, and use "Change of address" from the
   old property to the new one.
6. Update the Google Business Profile / any social profile links to the new
   domain.

## Already handled in the repo (nothing to do on the day)

- `robots.txt` is now served by `api/robots.ts` and builds its `Sitemap:` line from
  the configured origin, so it cannot point at the old host after the move.
- `sitemap.xml` is generated per request from the live offers, with the origin
  taken from the same setting.
- Role pages, canonicals, Open Graph, Twitter cards and JobPosting structured data
  all read the same origin.
- Referral links, share links and admin pass links read it too.

## Auth and email: nothing to change

- Auth is password sign-in only. There is no signup, magic link, OTP or password
  reset flow in the app, so Supabase has no email callback or redirect URL that
  the domain move would break. If an email flow is added later, set Supabase
  Auth → URL Configuration (Site URL and Redirect URLs) to the new domain then.
- Email now goes out through Resend, with reply-to `quickhireg@gmail.com` (the QuickHire inbox) and the from address on the verified domain. The old display address `hello@quickhire-eg.com` was replaced by the Gmail until the domain has a real mailbox, so
  the domain move does not touch any sending configuration. The mailbox itself
  needs MX records at the registrar before that address receives anything; that
  is independent of the website going live.

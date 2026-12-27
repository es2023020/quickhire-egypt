# The QuickHire Letter

The newsletter for people looking for sales and call centre work in Egypt. One
issue a week, published on the site first and ready to send by email.

## The decision: English, one language

English, because every listing, every application form and most of the jobs
themselves are in English, and a bilingual issue reads like a government form to
both audiences. If Arabic-first reach matters later, it becomes a second,
separate Arabic edition reusing this same structure, not a mixed issue.

## The fixed format

Every issue is the same five parts, in this order, and nothing else:

| Part | What it is | Length |
| --- | --- | --- |
| Opening | Two or three paragraphs on one idea | 100-150 words |
| Roles | 3-5 live roles, pay copied from the listing | 5 lines each |
| One useful thing | One thing a candidate can use today | 150-250 words |
| Closing | What is next, and one thing to do now | 2 sentences |

Rules that do not bend:

- **Never invent a role, a salary or a statistic.** Every role links to a live
  listing. The pay line is the employer's own wording, including "to be
  discussed", "net", "gross" and "up to".
- **Nothing that is not for the reader.** No company updates, no funding news,
  no "we are excited to announce".
- **A role that has closed is marked, not quietly left.** Past issues keep the
  roles they published; the issue page checks the board when it loads and
  labels any role that has since closed, with a link to what is open now. A
  failed check leaves the apply link alone: a fetch error must never tell a
  candidate a job is closed.

## Where an issue lives

| URL | What it is |
| --- | --- |
| `/newsletter` | The archive. Every issue, newest first. Indexable. |
| `/newsletter/issue-01` | One issue, permanent. Numbering is never reused or renumbered. |
| `/newsletter.xml` | RSS feed of every issue, for readers and syndication. |
| `/newsletter/email/issue-01.html` | The email body, built from the same content. `noindex`. |

The archive and the issues are real pages with real HTML head tags, not an
email-only product, so search can find them and so a shared link works forever.

Issue structured data is `BlogPosting` plus plain `mentions` of the roles,
never `JobPosting`. An archive cannot promise a role is still open, and stale
`JobPosting` data is what gets a site's job listings demoted. The offer page
owns `JobPosting`, and it 404s the moment a role closes.

## How it is built (and why it needs no new serverless function)

The site has exactly twelve serverless functions and all twelve are in use, so
the newsletter rides on the two that already exist:

- `api/offer-page.ts` prerenders the head tags for public pages. It now also
  answers `?issue=<slug>`, injected by a rewrite for `/newsletter/:slug`, and
  emits title, description, canonical, Open Graph and BlogPosting data.
- `api/sitemap.ts` lists `/newsletter` and every issue, from the same content
  file the pages read.

`vercel.json` carries the two rewrites. Nothing else was added to the function
budget.

## Publishing an issue

1. Add the issue to `src/content/newsletter/issues.json` (copy the shape of the
   last one). Newest goes at the top of the array.
2. `npm run newsletter:build` regenerates the email HTML, the plain-text
   version and the RSS feed into `public/`.
3. Commit everything, including the generated files.
4. Deploy, then check `/newsletter`, `/newsletter/issue-NN`, `/sitemap.xml` and
   `/newsletter/email/issue-NN.html`.
5. Only then, if email is live, schedule the send.

## Email: what is ready and what is not

Ready now: the content pipeline. Every issue produces an email body with inline
styles, a plain-text alternative, a preheader, and a public web version to use
as the "view in browser" link.

Not ready, in order of what has to happen:

1. **A sending domain.** `quickhire-eg.com` has to be bought, added to Vercel,
   and then given mail DNS: SPF, DKIM and DMARC records for whichever provider
   we use. Without DKIM and DMARC, a weekly job letter lands in spam.
2. **A provider.** Any of Resend, Buttondown, Brevo or Mailchimp works. Pick on
   price and on whether it does double opt-in natively. Set the sending address
   to `quickhireg@gmail.com`, which is the QuickHire inbox that a person actually reads.
3. **A list, with consent.** A subscriber table plus double opt-in, an
   unsubscribe link in every send, and a real postal address in the footer
   (Egyptian anti-spam practice and every provider's terms expect it).
4. **The unsubscribe tag.** `public/newsletter/email/*.html` carries the
   placeholder `{{unsubscribe_url}}`. Replace it with the provider's merge tag
   before the first send, and never send with the placeholder still in it.
5. **A test send to ourselves** before every issue, on a phone, checking that
   the pay lines and the apply links survive the email client.

Until 1-3 exist, the newsletter publishes on the site and nothing is sent. That
is deliberate: a send from an unverified domain burns the domain's reputation
before the list has a single subscriber.

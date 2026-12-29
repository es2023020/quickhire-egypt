# QuickHire SEO: the query map, what ranks where, and what is left for the domain

Written 29 December 2026, from the live board (23 open roles) and the code on main.

## What the board actually holds today

This decides which pages can exist honestly. A page for a group with no open role would be an
empty doorway, so it is not built; it switches on by itself when a role in it is published.

| Group | Open roles now | Page |
| --- | --- | --- |
| Customer service / call centre, any language | 12 | `/jobs/call-center-jobs` and `/ar/jobs/call-center-jobs` |
| Call centre in English | 6 | `/jobs/call-center-english` and the Arabic twin |
| Call centre in other languages | 6 (French 5, Spanish 1) | `/jobs/call-center-languages` and the Arabic twin |
| Telesales, outbound, cold calling | 8 | `/jobs/telesales` and the Arabic twin |
| Real estate / property consultant | 3 | `/jobs/real-estate-sales` and the Arabic twin |
| Night shift | 3 | `/jobs/night-shift` and the Arabic twin |
| Cairo | 23 | `/jobs/cairo` and the Arabic twin |
| French / Spanish only | 5 / 1 | `/jobs/french`, `/jobs/spanish` and their Arabic twins |

Dormant, live the day a role appears: German, Italian, Dutch, Portuguese, Giza, Alexandria,
remote / work from home. All 23 roles are in Cairo today; there is no Giza, Alexandria or remote
role to rank for, and inventing one would be the fake page Google punishes.

## The query map

Grouped by what the searcher wants, not by keyword. The Arabic is what an Egyptian actually types
(the spelling used on job boards here: كول سنتر, خدمة عملاء, شغل, وظائف, مرتب).

### 1. Call centre and customer service, general
| Query | Language | Page that should rank | Exists |
| --- | --- | --- | --- |
| وظائف كول سنتر | ar | /ar/jobs/call-center-jobs | yes |
| وظائف خدمة عملاء | ar | /ar/jobs/call-center-jobs | yes |
| شغل كول سنتر في القاهرة | ar | /ar/jobs/cairo | yes |
| call center jobs Egypt | en | /jobs/call-center-jobs | yes |
| customer service jobs Cairo | en | /jobs/call-center-jobs | yes |
| call centre vacancies Egypt | en | /jobs/call-center-jobs | yes |

### 2. English-speaking roles
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| وظائف كول سنتر انجليزي | ar | /ar/jobs/call-center-english | yes |
| شغل انجليزي كول سنتر مرتب | ar | /ar/jobs/call-center-english | yes |
| english speaking call center jobs cairo | en | /jobs/call-center-english | yes |
| call center jobs for english speakers egypt | en | /jobs/call-center-english | yes |

### 3. Language roles (the better-paid market)
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| وظائف كول سنتر فرنساوي | ar | /ar/jobs/french | yes |
| وظائف كول سنتر باللغات | ar | /ar/jobs/call-center-languages | yes |
| french call center jobs egypt | en | /jobs/french | yes |
| spanish call center jobs cairo | en | /jobs/spanish | yes |
| وظائف كول سنتر الماني / هولندي / ايطالي / برتغالي | ar | dormant twins | when a role exists |
| german / dutch / italian / portuguese speaking jobs egypt | en | dormant twins | when a role exists |

### 4. Telesales and outbound
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| وظائف تلي سيلز | ar | /ar/jobs/telesales | yes |
| وظائف كولد كولينج | ar | /ar/jobs/telesales | yes |
| وظائف مبيعات تليفونية | ar | /ar/jobs/telesales | yes |
| telesales jobs cairo | en | /jobs/telesales | yes |
| cold calling jobs egypt | en | /jobs/telesales | yes |

### 5. Real estate sales
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| وظائف عقارات | ar | /ar/jobs/real-estate-sales | yes |
| وظائف استشاري عقاري | ar | /ar/jobs/real-estate-sales | yes |
| real estate sales jobs new cairo | en | /jobs/real-estate-sales | yes |
| property consultant jobs egypt | en | /jobs/real-estate-sales | yes |

### 6. Night shifts
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| شغل ليلي | ar | /ar/jobs/night-shift | yes |
| وظائف شيفت ليلي | ar | /ar/jobs/night-shift | yes |
| night shift jobs cairo | en | /jobs/night-shift | yes |

### 7. Work from home
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| شغل من البيت | ar | /ar/jobs/remote | dormant: no remote role today |
| كول سنتر من المنزل | ar | /ar/jobs/remote | dormant |
| work from home jobs egypt | en | /jobs/remote | dormant |

This is the highest-volume Arabic phrase in the market (the job boards are full of "كول سنتر من
البيت" listings) and QuickHire has nothing to show for it. One remote role makes that page real.

### 8. City
| Query | Language | Page | Exists |
| --- | --- | --- | --- |
| وظائف القاهرة | ar | /ar/jobs/cairo | yes |
| وظائف الجيزة | ar | /ar/jobs/giza | dormant: no Giza role today |
| وظائف اسكندرية | ar | /ar/jobs/alexandria | dormant |
| jobs in cairo / giza / alexandria | en | twins | Cairo only |

### 9. Money and preparation (already ranking pages, now linked from every hub)
وظائف كول سنتر مرتب / مرتب كول سنتر في مصر / call center salary egypt → `/ar/salaries`, `/salaries`.
تحضير الانترفيو / interview questions call center egypt → `/ar/prep`, `/prep`.

## What was broken and is now fixed

1. **The first HTML was empty.** The home page, `/offers`, `/salaries` and every role page shipped
   a title and nothing else; the roles appeared only after JavaScript. All of them now carry their
   content, rendered from the live offers table, before any script runs.
2. **No site identity.** Organization and WebSite structured data are now sitewide, and role pages
   carry a BreadcrumbList.
3. **Arabic titles carried the English job title.** They are Arabic end to end now
   ("خدمة عملاء إنجليزي في القاهرة | QuickHire"), with the employer's own wording kept in the page.
4. **Internal links were thin.** Every hub links its sibling hubs, the salary page, the prep page
   and the full board; the home page, the board and every role page link the hubs; every Arabic
   page links the Arabic hubs.
5. **JobPosting was weak.** validThrough now always ends in the future, a remote role no longer
   claims a street address, the governorate comes from the listing instead of assuming Cairo, an
   "up to" salary is sent as a ceiling not a floor, and an employer published under a label is
   declared confidential.
6. **The sitemap listed pages that did not exist and missed the ones that do.** It is built from
   the live board: 23 roles, 23 Arabic role pages, 9 live hubs in both languages, the static pages
   and the newsletter issues.

## The off-site plan (written, not executed)

Priority order for a new domain. Links from places he already controls come first because they are
free and instant; a brand-new domain with no links is the slowest thing to fix later.

1. **His own profiles, this week, no account needed from me:** the Instagram and TikTok bios of
   QuickHire, the LinkedIn company page, the Gmail signature, the WhatsApp Business profile, the
   Telegram channel, and the footer of every document he sends. All of these can point at
   quickhire-eg.com the day it resolves.
2. **Job groups he is already in (his accounts):** the Egyptian Facebook job groups and Telegram
   channels where he posts roles. Each post links the hub page that matches the role, not the home
   page. This is the single biggest source of both links and applicants in this market.
3. **Wuzzuf and Bayt company profiles (his accounts):** a company page on each, with the site in
   the profile. Both allow a company profile and both are already where this audience searches.
4. **University career pages (his outreach, not his accounts):** the career centres of Cairo,
   Ain Shams, GUC, AUC, Helwan and the private universities post employer links on request. A
   one-paragraph email per centre, sent from quickhireg@gmail.com, is the cheapest .edu link
   available in Egypt.
5. **The employers he already talks to:** ask each one to list QuickHire as a hiring partner on
   their careers page. ATAIN, TTEC and Teleperformance are the three worth asking first.
6. **The BPO community:** LinkedIn posts from his own profile (not the company page) do better
   here than anything else; the recruiters who share them are the same people who link back.
7. **Later, and only if it stays honest:** a monthly "what the board pays" post built from the
   salary page, which is the one page here with data nobody else publishes.

## The post-domain checklist (his hands, in order)

1. **Buy quickhire-eg.com.** One year is enough; auto-renew on.
2. **Vercel → the QuickHire project → Settings → Domains:** add `quickhire-eg.com` and
   `www.quickhire-eg.com`, and set the two DNS records at the registrar exactly as Vercel shows
   them. `www` should redirect to the bare domain (or the reverse, but pick one and keep it).
3. **Vercel → Settings → Environment Variables:** set `SITE_ORIGIN` and `VITE_SITE_ORIGIN` to
   `https://quickhire-eg.com`. Then redeploy: env changes only reach builds made after they are
   saved. This one step moves every canonical, hreflang, structured-data URL, the sitemap and
   robots.txt to the new domain.
4. **Check three URLs by hand** after the deploy: `https://quickhire-eg.com/` (canonical and og:url
   say quickhire-eg.com), `https://quickhire-eg.com/robots.txt` (Sitemap line points at the new
   domain), `https://quickhire-eg.com/sitemap.xml` (same).
5. **Resend → Domains:** add quickhire-eg.com and add the DKIM/SPF records it gives. Until this is
   done, application emails still go out from the old address and some will land in spam.
6. **Google Search Console:** add the domain property (DNS verification is the cleanest), submit
   `https://quickhire-eg.com/sitemap.xml`, then use URL Inspection on `/`, `/ar`, `/offers` and two
   role pages and press "Request indexing" on each.
7. **Bing Webmaster Tools:** import the site from Search Console (one click) and submit the same
   sitemap. Bing also feeds some of the Arabic search apps.
8. **Google Business Profile:** only if he wants a physical presence listed; a hiring platform with
   no walk-in office should skip it rather than risk a suspended profile.
9. **Measure from day 14, not day 1:** Search Console → Performance, filtered to Egypt, and watch
   three things: impressions for the hub pages, which Arabic queries bring them, and whether the
   role pages appear under the Jobs tab. Nothing here is worth reading before the domain has been
   live for two weeks.

## What to expect, honestly

The site cannot rank before Google has indexed it, and indexing needs the domain and Search
Console. The Arabic hubs are the fastest wins because the competition there is thin job-board
pages; the English ones compete with Wuzzuf, Bayt and the employers' own pages and will take
months. Google Jobs needs the JobPosting data plus an indexed page, so it follows indexing, not
the other way round.

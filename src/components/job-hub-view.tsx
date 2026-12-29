import { formatNumber, hubBySlug, hubPay, hubRoles, hubPath, liveHubs, type HubRole } from "@/lib/job-hubs";

/**
 * One renderer for both halves of a hub page. The copy comes from the same JSON
 * the serverless function renders, and the roles are the live board, so what a
 * candidate sees after hydration matches what the crawler was served.
 *
 * Links are plain anchors on purpose: these pages are crawled more than they are
 * clicked, and an anchor keeps the prerendered HTML and the app identical.
 */
export function JobHubView({ slug, lang, roles }: { slug: string; lang: "en" | "ar"; roles: HubRole[] }) {
  const hub = hubBySlug(slug);
  if (!hub) return null;

  const copy = hub[lang];
  const mine = hubRoles(hub, roles);
  const pay = hubPay(mine);
  const others = liveHubs(roles).filter((item) => item.slug !== hub.slug);
  const ar = lang === "ar";

  const locations = [...new Set(mine.map((role) => String(role.location || "").trim()).filter(Boolean))].slice(0, 5);
  const shifts = [...new Set(mine.map((role) => String(role.shift_type || "").trim()).filter(Boolean))].slice(0, 5);
  const languages = [...new Set(mine.map((role) => String(role.language || "").trim()).filter(Boolean))].slice(0, 6);

  const facts: string[] = [];
  facts.push(ar ? `عدد الوظائف المفتوحة: ${mine.length}` : `Open roles: ${mine.length}`);
  if (pay)
    facts.push(
      ar
        ? `المرتب في الإعلانات: من ${formatNumber(pay.min)} لـ ${formatNumber(pay.max)} جنيه في الشهر، وكل رقم زي ما الشركة كتبته`
        : `Pay on the listings: EGP ${formatNumber(pay.min)} to ${formatNumber(pay.max)} a month, each figure as the employer wrote it`
    );
  if (locations.length) facts.push(`${ar ? "الأماكن" : "Locations"}: ${locations.join(" · ")}`);
  if (shifts.length) facts.push(`${ar ? "الشيفتات" : "Shifts"}: ${shifts.join(" · ")}`);
  if (languages.length) facts.push(`${ar ? "اللغات" : "Languages"}: ${languages.join(" · ")}`);

  const links = [
    ...others.map((item) => ({ href: hubPath(item, lang), label: item[lang].h1 })),
    { href: ar ? "/ar/salaries" : "/salaries", label: ar ? "مرتبات الكول سنتر بالأرقام" : "What these roles pay" },
    { href: ar ? "/ar/prep" : "/prep", label: ar ? "تحضير الإنترفيو" : "Interview prep" },
    { href: ar ? "/ar/offers" : "/offers", label: ar ? "كل الوظائف المفتوحة" : "All open roles" },
  ];

  return (
    <div dir={ar ? "rtl" : "ltr"} lang={lang} className="bg-background px-4 py-12 text-white">
      <main className="mx-auto w-full max-w-3xl">
        <h1 className="text-3xl font-extrabold leading-tight">{copy.h1}</h1>
        <p className="mt-4 text-sm leading-loose text-zinc-300">{copy.intro}</p>

        {facts.length ? (
          <ul className="mt-6 space-y-1 rounded-2xl border border-white/10 bg-surface-1 p-4 text-sm leading-relaxed text-zinc-200">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        ) : null}

        {copy.sections.map((section, i) => (
          <section key={i} className="mt-8">
            {section.h2 ? <h2 className="text-lg font-bold">{section.h2}</h2> : null}
            {section.paragraphs?.map((text, n) => (
              <p key={n} className="mt-3 text-sm leading-loose text-zinc-300">
                {text}
              </p>
            ))}
            {section.bullets?.length ? (
              <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-loose text-zinc-200">
                {section.bullets.map((text, n) => (
                  <li key={n}>{text}</li>
                ))}
              </ul>
            ) : null}
            {section.roles && mine.length ? (
              <ul className="mt-4 grid gap-3">
                {mine.map((offer) => (
                  <li key={offer.slug}>
                    <a
                      href={`${ar ? "/ar" : ""}/offers/${offer.slug}`}
                      className="block rounded-2xl border border-white/10 bg-surface-1 p-4 hover:border-white/20"
                    >
                      <span className="text-sm font-bold text-white">{offer.title}</span>
                      <div
                        dir="ltr"
                        className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400 ${
                          ar ? "justify-end" : ""
                        }`}
                      >
                        {offer.company ? <span>{offer.company}</span> : null}
                        {offer.location ? <span>{offer.location}</span> : null}
                        {offer.salary_text ? <span className="text-primary">{offer.salary_text}</span> : null}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <div className="mt-10 flex flex-wrap gap-2">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-zinc-200 hover:border-white/30"
            >
              {link.label}
            </a>
          ))}
        </div>

        <p className="mt-10 text-xs text-zinc-400">
          {ar
            ? "مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها"
            : "Free for candidates · No middlemen · The employer hears your voice note themselves"}
        </p>
      </main>
    </div>
  );
}

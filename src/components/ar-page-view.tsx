import { Link } from "@tanstack/react-router";
import { AR_PAGES } from "@/lib/ar-copy";

type OfferLite = { slug: string; title: string; company?: string | null; location?: string | null; salary_text?: string | null };

/**
 * One renderer for every Arabic page. The copy comes from the same module the
 * server uses for the first HTML, so hydration shows exactly what the crawler saw.
 */
export function ArPageView({ path, roles }: { path: string; roles?: OfferLite[] }) {
  const page = AR_PAGES[path];
  if (!page) return null;

  return (
    <div dir="rtl" lang="ar" className="bg-background px-4 py-12 text-white">
      <main className="mx-auto w-full max-w-3xl">
        <h1 className="text-3xl font-extrabold leading-tight">{page.h1}</h1>
        <p className="mt-4 text-sm leading-loose text-zinc-300">{page.intro}</p>

        {page.sections.map((section, i) => (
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
            {section.roles && roles?.length ? (
              <ul className="mt-4 grid gap-3">
                {roles.map((offer) => (
                  <li key={offer.slug}>
                    {/* The whole card is the tap target: on a phone, a thumb
                        aiming at the title should not have to hit the words. */}
                    <Link
                      to="/ar/offers/$slug"
                      params={{ slug: offer.slug }}
                      className="block rounded-2xl border border-white/10 bg-surface-1 p-4 hover:border-white/20"
                    >
                      <span className="text-sm font-bold text-white hover:text-primary">{offer.title}</span>
                    {/* English meta inside an Arabic card keeps its own direction,
                        so a separator cannot jump to the end of the line. */}
                    <div dir="ltr" className="mt-1.5 flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-xs text-zinc-400">
                      {offer.company ? <span>{offer.company}</span> : null}
                      {offer.location ? <span>{offer.location}</span> : null}
                        {offer.salary_text ? <span className="text-primary">{offer.salary_text}</span> : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <p className="mt-10 text-xs text-zinc-400">مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها</p>
      </main>
    </div>
  );
}

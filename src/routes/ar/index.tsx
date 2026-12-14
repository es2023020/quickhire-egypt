import { createFileRoute, Link } from "@tanstack/react-router";

const SITE = "https://quickhire-egypt.vercel.app";

export const Route = createFileRoute("/ar/")({
  head: () => ({
    meta: [
      // Copy from the Arabic pack, verbatim. The chrome stays English; this page
      // is Arabic because people search in Arabic.
      { title: "QuickHire مصر: وظائف كول سنتر وخدمة عملاء بمرتب مكتوب" },
      {
        name: "description",
        content:
          "وظائف كول سنتر وخدمة عملاء وسيلز في القاهرة والجيزة بمرتبات من 12,000 لـ 63,394 جنيه. الشركات بتسمع فويس نوتك بنفسها، والتقديم مجاني للمتقدمين.",
      },
      { property: "og:locale", content: "ar_EG" },
      { property: "og:locale:alternate", content: "en_US" },
      { property: "og:title", content: "QuickHire مصر: وظائف كول سنتر وخدمة عملاء بمرتب مكتوب" },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/ar` },
      { rel: "alternate", hrefLang: "ar-EG", href: `${SITE}/ar` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/ar` },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap",
      },
    ],
  }),
  component: ArabicHome,
});

function ArabicHome() {
  return (
    <div
      dir="rtl"
      lang="ar"
      style={{ fontFamily: '"Cairo", system-ui, "Segoe UI", sans-serif' }}
      className="min-h-screen bg-background text-white"
    >
      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <span className="font-display text-lg font-bold">
            QuickHire <span className="text-primary">مصر</span>
          </span>
          <nav className="flex items-center gap-4 text-xs font-semibold text-zinc-300">
            <Link to="/offers" className="hover:text-white">
              الوظائف
            </Link>
            <a href="/" hrefLang="en" className="hover:text-white">
              English
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-14">
        <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
          لاقي شغل كول سنتر بمرتب مكتوب قبل ما تقدم
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-300">
          وظائف خدمة عملاء وسيلز وتلي سيلز في القاهرة والجيزة. كل وظيفة مكتوب فيها المرتب والشيفت، والشركة بتسمع
          صوتك بنفسها.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/offers"
            className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-black hover:bg-[#c2ff47]"
          >
            بص على الوظائف
          </Link>
          <Link
            to="/how-it-works"
            className="rounded-xl border border-white/15 bg-surface-1 px-6 py-3 text-sm font-bold text-white hover:bg-surface-2"
          >
            إزاي بتقدم؟
          </Link>
        </div>

        <section className="mt-12">
          <h2 className="text-lg font-bold">٣ خطوات</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              "اختار وظيفة مرتبها ومكانها مناسبينك.",
              "ارفع الـ CV وسجّل فويس نوت ٦٠ ثانية.",
              "الشركة بتسمعك وترد عليك على واتساب.",
            ].map((step, i) => (
              <li key={i} className="rounded-2xl border border-white/10 bg-surface-1 p-4">
                <span className="text-xs font-bold text-primary">{i + 1}</span>
                <p className="mt-2 text-sm leading-relaxed text-zinc-200">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <p className="mt-10 text-xs text-zinc-400">مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها</p>
      </main>
    </div>
  );
}

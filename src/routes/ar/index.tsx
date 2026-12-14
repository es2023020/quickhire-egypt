import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/ar/")({
  component: ArabicHome,
});

/** Copy is the Arabic pack's, verbatim. The head is built server-side. */
function ArabicHome() {
  return (
    <div dir="rtl" lang="ar" className="bg-background px-4 py-12 text-white">
      <main className="mx-auto w-full max-w-3xl">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
          لاقي شغل كول سنتر بمرتب مكتوب قبل ما تقدم
        </h1>
        <p className="mt-4 text-base leading-loose text-zinc-300">
          وظائف خدمة عملاء وسيلز وتلي سيلز في القاهرة والجيزة. كل وظيفة مكتوب فيها المرتب والشيفت، والشركة بتسمع
          صوتك بنفسها.
        </p>

        <ol className="mt-8 grid gap-3 sm:grid-cols-3">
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

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/ar/offers" className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-black hover:bg-[#c2ff47]">
            بص على الوظائف
          </Link>
          <Link
            to="/how-it-works"
            className="rounded-xl border border-white/15 bg-surface-1 px-6 py-3 text-sm font-bold text-white hover:bg-surface-2"
          >
            إزاي بتقدم؟
          </Link>
        </div>

        <p className="mt-10 text-xs text-zinc-400">مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها</p>
      </main>
    </div>
  );
}

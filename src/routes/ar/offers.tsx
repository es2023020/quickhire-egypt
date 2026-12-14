import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listOffers } from "@/lib/offers.functions";

const offersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export const Route = createFileRoute("/ar/offers")({
  loader: ({ context }) => context.queryClient.ensureQueryData(offersQO),
  component: ArabicOffers,
});

/**
 * Live roles inside the Arabic shell. The role titles stay English on purpose:
 * there is no Arabic copy for an individual role yet, and a machine-translated
 * job ad would do more harm than good. No /ar/offers/<slug> page exists until
 * that copy does.
 */
function ArabicOffers() {
  const { data: offers } = useSuspenseQuery(offersQO);
  const live = offers.filter((o) => (o as { status?: string }).status !== "on_hold");

  return (
    <div dir="rtl" lang="ar" className="bg-background px-4 py-12 text-white">
      <main className="mx-auto w-full max-w-3xl">
        <h1 className="text-3xl font-extrabold leading-tight">وظائف كول سنتر وخدمة عملاء شغالة دلوقتي</h1>
        <p className="mt-4 text-sm leading-loose text-zinc-300">
          الوظائف اللي تحت كلها مفتوحة ومحتاجة ناس دلوقتي، مش إعلانات قديمة. كل وظيفة مكتوب فيها المرتب والمكان
          والشيفت قبل ما تقدم. بعد ما تبعت الـ CV بتاعك، هتسجل فويس نوت ٦٠ ثانية، وفريق التوظيف في الشركة نفسه هو اللي
          بيسمعه.
        </p>

        <ul className="mt-8 grid gap-3">
          {live.map((offer) => (
            <li key={offer.slug} className="rounded-2xl border border-white/10 bg-surface-1 p-4">
              <Link to="/offers/$slug" params={{ slug: offer.slug }} className="text-sm font-bold text-white hover:text-primary">
                {offer.title}
              </Link>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                <span>{offer.company}</span>
                {offer.location ? <span>· {offer.location}</span> : null}
                {offer.salary_text ? <span className="text-primary">· {offer.salary_text}</span> : null}
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-10 text-xs text-zinc-400">مجاني للمتقدمين · مفيش وسطاء · الشركة بتسمع الفويس نوت بنفسها</p>
      </main>
    </div>
  );
}

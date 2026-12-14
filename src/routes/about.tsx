import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mic, ShieldCheck, Users2, Wallet } from "lucide-react";
import { siteUrl } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About QuickHire: why we start with your voice" },
      {
        name: "description",
        content:
          "Egypt hires call centre and sales staff on a CV and a short conversation. QuickHire exists so the hiring team hears the person before it decides who to call.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/about") },
      { property: "og:title", content: "About QuickHire" },
      {
        property: "og:description",
        content:
          "The voice is the part of an application nobody hears until the interview. We move it to the front.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "About QuickHire" },
      {
        name: "twitter:description",
        content:
          "The voice is the part of an application nobody hears until the interview. We move it to the front.",
      },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/about") }],
  }),
  component: AboutPage,
});

const beliefs = [
  {
    icon: Mic,
    title: "The voice comes before the paperwork",
    body: "A hiring team can hear whether someone can hold a queue in the time it takes to say hello. So the recording travels with the application instead of waiting for the interview.",
  },
  {
    icon: ShieldCheck,
    title: "A listing means the job exists",
    body: "Roles are confirmed with the company before they appear. Salary, location and shift are written the way the employer gave them, not rounded up to look better.",
  },
  {
    icon: Wallet,
    title: "Candidates never pay",
    body: "Applying, interviewing and getting placed cost the person looking for work nothing. Employers pay a fixed fee when they hire, and that is the whole business.",
  },
];

function AboutPage() {
  return (
    <div className="bg-background text-foreground">
      <section className="relative overflow-hidden bg-hero py-20 md:py-28 border-b border-white/[0.06]">
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:4rem_4rem] pointer-events-none" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 size-96 rounded-full bg-primary/[0.08] blur-[100px] pointer-events-none" />
        <div className="relative mx-auto max-w-3xl px-6 md:px-8 space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300">
            <Mic className="size-3.5 text-primary" /> About QuickHire
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-white leading-tight">
            The voice is the interview.
          </h1>
          <p className="text-base md:text-lg text-[#E4E4E7]/90 leading-relaxed max-w-2xl">
            Why QuickHire exists, in the words of the person who started it.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16 md:py-24 md:px-8 space-y-10">
        <div className="space-y-5">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">Two doors</h2>
          <p className="text-[#E4E4E7]/90 leading-relaxed">QuickHire started with two doors.</p>
          <p className="text-[#E4E4E7]/90 leading-relaxed">
            The first was as a candidate. Applying for call centre work in Egypt is a volume game. You send the same CV
            to dozens of adverts, most of them never answer, and the ones that do ask you to come in and say the same
            things again. Nobody ever hears what you actually sound like, which is the only thing the job is really
            about.
          </p>
          <p className="text-[#E4E4E7]/90 leading-relaxed">
            The second was from the other side. Working as a recruiter, the same problem upside down. Hundreds of CVs
            that look identical, a shortlist built on guesswork, and interviews spent discovering in the first two
            minutes that the person cannot hold a queue in the language the account needs.
          </p>
          <p className="text-[#E4E4E7]/90 leading-relaxed">
            Both sides were losing for the same reason. The evidence that decides it was arriving too late, after
            everyone had already spent the time.
          </p>
          <p className="text-[#E4E4E7]/90 leading-relaxed">
            So QuickHire asks for the voice first. Every application arrives with a recording in the language the role
            runs in, made by the person, in their own words, next to their CV and their answers. The hiring team hears
            it before deciding who to meet. The candidate gets judged on the thing that actually predicts the job
            rather than on how well their CV was formatted.
          </p>
          <p className="text-[#E4E4E7]/90 leading-relaxed">That is the whole product. It is not clever. It is just earlier.</p>
        </div>

        <div className="space-y-5">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">
            The work we actually place
          </h2>
          <p className="text-[#E4E4E7]/90 leading-relaxed">
            These are the jobs on the board, and the ones we know how to fill. If a role is not one of these, it is not
            here.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              ["Inbound customer care", "Answering customers who call or write first, in the language the account runs in."],
              ["Technical support", "Tier-one troubleshooting for products and services, mostly by phone and chat."],
              ["Outbound sales and upselling", "Calling with an offer, and growing an account that already exists."],
              ["Renewals and retention", "Keeping customers who are thinking about leaving, and renewing the ones who stay."],
              ["Cold calling and SDR work", "First contact, pipeline building, and appointments for a sales floor."],
              ["Back office, chat and email support", "The written side of service: tickets, chat queues and account admin."],
            ].map(([title, body]) => (
              <li key={title} className="rounded-xl border border-white/[0.08] bg-surface-1 p-4">
                <span className="font-semibold text-white text-sm">{title}</span>
                <p className="mt-1 text-xs leading-relaxed text-[#E4E4E7]/80">{body}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          {beliefs.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 shadow-xl shadow-black/40">
              <span className="grid size-9 place-items-center rounded-xl border border-primary/40 bg-surface-2 text-primary">
                <Icon className="size-4" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-white leading-snug">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E4E4E7]/85">{body}</p>
            </div>
          ))}
        </div>

        <div className="space-y-5">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">What we do not do</h2>
          <p className="text-[#E4E4E7]/90 leading-relaxed">
            We do not charge candidates, we do not post a role we have not confirmed, and we do not pass a CV around to
            companies that never asked for it. If a listing stops being real, it comes down.
          </p>
        </div>

        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-6 md:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-xl md:text-2xl font-bold text-white">Hear it for yourself.</h2>
            <p className="mt-1 text-sm text-[#E4E4E7]/85">
              Browse the live roles, or write to us if something does not look right.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/offers"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47] transition-colors"
            >
              Browse Jobs <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface-1 px-5 py-3 text-sm font-semibold text-white hover:bg-surface-3 transition-colors"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

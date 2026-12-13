import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Lock, Mic, FileText, Trash2, Mail, ArrowLeft } from "lucide-react";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy & Terms | QuickHire Egypt" },
      {
        name: "description",
        content:
          "What QuickHire collects, how your CV and voice recording are stored, who can see them, and how to ask for deletion.",
      },
    ],
    links: [{ rel: "canonical", href: siteUrl("/privacy") }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground py-16 md:py-24 px-6 md:px-8">
      <div className="mx-auto max-w-3xl space-y-10">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-white transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to Home
          </Link>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
            <ShieldCheck className="size-3.5" /> Data Protection &amp; Candidate Rights
          </div>
          <h1 className="mt-4 font-display text-4xl md:text-5xl font-bold tracking-tight text-white">
            Privacy Policy &amp; Terms
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Last updated: December 7, 2026 · QuickHire Egypt
          </p>
        </div>

        <div className="space-y-6 rounded-3xl border border-white/10 bg-surface-1 p-7 md:p-10 shadow-2xl">
          <section className="space-y-2.5">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <FileText className="size-4 text-primary" /> 1. Information We Collect
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              When you apply for a job on QuickHire, we collect only the information needed to evaluate and match you with the hiring employer: your full name, email address, Egyptian mobile number, city/district, work experience, answers to role-specific screening questions, your uploaded CV (PDF/DOCX), and your recorded voice note(s).
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Mic className="size-4 text-primary" /> 2. Voice Recordings &amp; Privacy
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              When you apply, your voice recording is stored securely and linked to your application. While AI screening is switched off, your recording is not sent to any AI provider: it is not transcribed, scored, or analysed by AI. Only the employer who received your application can play it, and only for the role you applied to. If AI screening is switched on in future, we will ask for your consent before your recording is sent to a third-party AI provider for transcription and evaluation, and we will name that provider first. You can always apply without agreeing to AI scoring. No one else at the hiring company, and no other employer on QuickHire, can open your recording.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Lock className="size-4 text-primary" /> 3. Storage, Security &amp; Access Control
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              Application records, CVs, and audio files are stored in encrypted Supabase cloud storage and PostgreSQL with Row Level Security (RLS). Only authenticated QuickHire operations staff and the authenticated hiring employer for the role you applied to can access your full dossier. Public job pages never expose your personal details.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Trash2 className="size-4 text-primary" /> 4. Retention &amp; Right to Deletion
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              We retain candidate applications for up to 12 months to support interview scheduling, 90-day client cooldown checks, and Smart Pool re-matching (only if you opt in). In accordance with Egypt&apos;s Personal Data Protection Law (Law No. 151 of 2020), you may request a copy of your data or permanent deletion of your CV, voice recordings, and profile at any time.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Mail className="size-4 text-primary" /> 5. Terms &amp; Contact
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              QuickHire is 100% free for candidates—we never charge job seekers any fee for applying, interviewing, or placement. Submitting false information or someone else&apos;s voice recording may result in disqualification. For privacy requests, data deletion, or employer inquiries, contact{" "}
              <a href="mailto:hello@quickhire-eg.com" className="text-primary font-semibold hover:underline">
                hello@quickhire-eg.com
              </a>{" "}
              or message our team on WhatsApp at{" "}
              <a href="https://wa.me/201029324783" target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline">
                +20 102 932 4783
              </a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

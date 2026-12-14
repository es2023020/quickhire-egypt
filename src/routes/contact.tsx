import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { siteUrl } from "@/lib/site";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact QuickHire" },
      {
        name: "description",
        content:
          "Write to QuickHire about a role, an application, a listing or hiring. We read every message and answer by email.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteUrl("/contact") },
      { property: "og:title", content: "Contact QuickHire" },
      {
        property: "og:description",
        content: "A question about a role, an application or hiring? Write to us and we will answer by email.",
      },
      { property: "og:image", content: siteUrl("/og-image.png") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Contact QuickHire" },
      { name: "twitter:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/contact") }],
  }),
  component: ContactPage,
});

// The same list the About page uses. A technical support candidate should not
// have to call themselves a customer service candidate to ask a question.
const WHO = [
  { value: "candidate-care", label: "Candidate: inbound customer care" },
  { value: "candidate-tech", label: "Candidate: technical support" },
  { value: "candidate-sales", label: "Candidate: outbound sales and upselling" },
  { value: "candidate-retention", label: "Candidate: renewals and retention" },
  { value: "candidate-sdr", label: "Candidate: cold calling and SDR" },
  { value: "candidate-backoffice", label: "Candidate: back office, chat and email support" },
  { value: "employer", label: "Employer: I want to hire" },
  { value: "other", label: "Something else" },
];

function ContactPage() {
  const [startedAt] = useState(() => Date.now());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [who, setWho] = useState("candidate-care");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, never shown
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          audience: who,
          message,
          website,
          started_at: startedAt,
          page: typeof window !== "undefined" ? window.location.pathname : "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.fields) setFieldErrors(data.fields as Record<string, string>);
        setError(String(data?.error || "The message did not go through. Please try again."));
        return;
      }
      setSent(true);
    } catch {
      setError("The message did not go through. Check your connection and try again, or email us directly.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-background text-foreground">
      <section className="relative overflow-hidden bg-hero py-16 md:py-24 border-b border-white/[0.06]">
        <div className="absolute inset-0 opacity-[0.03] [background-image:linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:4rem_4rem] pointer-events-none" />
        <div className="relative mx-auto max-w-3xl px-6 md:px-8 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-1 px-4 py-1.5 text-xs font-semibold text-zinc-300">
            <MessageCircle className="size-3.5 text-primary" /> Contact
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            Write to us.
          </h1>
          <p className="text-base text-[#E4E4E7]/90 leading-relaxed max-w-2xl">
            A question about a role, an application that went quiet, a listing that looks wrong, or hiring. Every
            message is read, and we answer by email.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 md:py-16 md:px-8">
        {sent ? (
          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-8 text-center">
            <CheckCircle2 className="mx-auto size-10 text-primary" />
            <h2 className="mt-4 font-display text-2xl font-bold text-white">Your message is with us.</h2>
            <p className="mt-2 text-sm text-[#E4E4E7]/90 leading-relaxed">
              We have it saved and we will reply to the email address you gave. If it is urgent, write to{" "}
              <a href="mailto:quickhireg@gmail.com" className="text-primary font-semibold hover:underline">
                quickhireg@gmail.com
              </a>
              .
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Your name *</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={120}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-primary/60 focus:outline-none"
                  placeholder="Your full name"
                />
                {fieldErrors.name && <span className="mt-1 block text-xs text-red-400">{fieldErrors.name}</span>}
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Email *</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={200}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-primary/60 focus:outline-none"
                  placeholder="you@example.com"
                />
                {fieldErrors.email && <span className="mt-1 block text-xs text-red-400">{fieldErrors.email}</span>}
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Phone (optional)</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={32}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-primary/60 focus:outline-none"
                  placeholder="+20 10 0000 0000"
                />
                {fieldErrors.phone && <span className="mt-1 block text-xs text-red-400">{fieldErrors.phone}</span>}
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Who are you?</span>
                <select
                  value={who}
                  onChange={(e) => setWho(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white focus:border-primary/60 focus:outline-none"
                >
                  {WHO.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Not shown, not read aloud: a bot fills it in. */}
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
              name="website"
            />

            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Message *</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={7}
                maxLength={4000}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-primary/60 focus:outline-none"
                placeholder="Tell us what you need. If it is about an application, the role title and your phone number help us find it."
              />
              {fieldErrors.message && <span className="mt-1 block text-xs text-red-400">{fieldErrors.message}</span>}
            </label>

            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47] transition-colors disabled:opacity-60"
              >
                {sending ? "Sending…" : "Send message"} <ArrowRight className="size-4" />
              </button>
              <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" /> Your message is stored so it cannot be lost.
              </p>
            </div>
          </form>
        )}

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <a
            href="mailto:quickhireg@gmail.com"
            className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 hover:border-white/20 transition-colors"
          >
            <Mail className="size-5 text-primary" />
            <h3 className="mt-3 font-display text-base font-bold text-white">Email</h3>
            <p className="mt-1 text-sm text-[#E4E4E7]/85">quickhireg@gmail.com</p>
          </a>
          <a
            href="https://wa.me/201029324783"
            target="_blank"
            rel="noreferrer"
            className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 hover:border-white/20 transition-colors"
          >
            <MessageCircle className="size-5 text-primary" />
            <h3 className="mt-3 font-display text-base font-bold text-white">WhatsApp</h3>
            <p className="mt-1 text-sm text-[#E4E4E7]/85">Open a chat with the team</p>
          </a>
        </div>
      </section>
    </div>
  );
}

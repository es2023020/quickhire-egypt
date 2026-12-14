import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Mail, MessageCircle } from "lucide-react";
import { siteUrl } from "@/lib/site";

export const Route = createFileRoute("/ar/contact")({
  head: () => ({
    meta: [
      { title: "كلّم QuickHire" },
      {
        name: "description",
        content: "عندك سؤال عن وظيفة أو طلب أو إعلان، أو عايز توظّف؟ اكتبلنا وهنرد عليك بالإيميل.",
      },
      { property: "og:url", content: siteUrl("/ar/contact") },
      { property: "og:title", content: "كلّم QuickHire" },
      { property: "og:image", content: siteUrl("/og-image.png") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/ar/contact") }],
  }),
  component: ArContact,
});

const WHO = [
  { value: "candidate-care", label: "متقدم: خدمة عملاء داخلة" },
  { value: "candidate-tech", label: "متقدم: دعم فني" },
  { value: "candidate-sales", label: "متقدم: سيلز خارج وupselling" },
  { value: "candidate-retention", label: "متقدم: تجديد وretention" },
  { value: "candidate-sdr", label: "متقدم: كولد كولينج وSDR" },
  { value: "candidate-backoffice", label: "متقدم: باك أوفيس وشات وإيميل" },
  { value: "employer", label: "شركة: عايز أوظّف" },
  { value: "other", label: "حاجة تانية" },
];

function ArContact() {
  const [startedAt] = useState(() => Date.now());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [who, setWho] = useState("candidate-care");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, audience: who, message, website, started_at: startedAt, page: "/ar/contact" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.fields) setFields(data.fields as Record<string, string>);
        setError(String(data?.error || "الرسالة مبعتتش. جرّب تاني."));
        return;
      }
      setSent(true);
    } catch {
      setError("الرسالة مبعتتش. اتأكد من النت وجرّب تاني، أو ابعتلنا إيميل على طول.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div dir="rtl" lang="ar" className="bg-background px-4 py-12 text-white">
      <main className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-extrabold leading-tight">كلّمنا</h1>
        <p className="mt-4 text-sm leading-loose text-zinc-300">
          سؤال عن وظيفة، أو طلب سكت، أو إعلان شكله غلط، أو عايز توظّف. كل رسالة بتتقري، وبنرد بالإيميل.
        </p>

        {sent ? (
          <div className="mt-8 rounded-2xl border border-primary/30 bg-primary/10 p-6 text-center">
            <CheckCircle2 className="mx-auto size-9 text-primary" />
            <h2 className="mt-3 text-xl font-bold">وصلتنا رسالتك</h2>
            <p className="mt-2 text-sm leading-loose text-zinc-200">
              محفوظة عندنا وهنرد على الإيميل اللي كتبته. لو مستعجل:{" "}
              <a href="mailto:quickhireg@gmail.com" className="font-semibold text-primary underline">
                quickhireg@gmail.com
              </a>
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-xs font-bold text-zinc-300">اسمك *</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white focus:border-primary/60 focus:outline-none"
              />
              {fields.name && <span className="mt-1 block text-xs text-red-400">اكتب اسمك.</span>}
            </label>
            <label className="block">
              <span className="text-xs font-bold text-zinc-300">الإيميل *</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={200}
                dir="ltr"
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white focus:border-primary/60 focus:outline-none"
                placeholder="you@example.com"
              />
              {fields.email && <span className="mt-1 block text-xs text-red-400">اكتب إيميل نقدر نرد عليه.</span>}
            </label>
            <label className="block">
              <span className="text-xs font-bold text-zinc-300">الموبايل (اختياري)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={32}
                dir="ltr"
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white focus:border-primary/60 focus:outline-none"
                placeholder="01xxxxxxxxx"
              />
              {fields.phone && <span className="mt-1 block text-xs text-red-400">الرقم شكله ناقص.</span>}
            </label>
            <label className="block">
              <span className="text-xs font-bold text-zinc-300">انت مين؟</span>
              <select
                value={who}
                onChange={(e) => setWho(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white focus:border-primary/60 focus:outline-none"
              >
                {WHO.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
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
              <span className="text-xs font-bold text-zinc-300">الرسالة *</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={6}
                maxLength={4000}
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white focus:border-primary/60 focus:outline-none"
                placeholder="اكتب محتاج إيه. لو الكلام عن طلب، اكتب اسم الوظيفة ورقمك عشان نلاقيه."
              />
              {fields.message && <span className="mt-1 block text-xs text-red-400">اكتب شوية كلام أكتر.</span>}
            </label>
            {error && <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground hover:bg-[#c2ff47] disabled:opacity-60"
            >
              {sending ? "بيبعت…" : "ابعت الرسالة"}
            </button>
          </form>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <a href="mailto:quickhireg@gmail.com" className="rounded-2xl border border-white/[0.08] bg-surface-1 p-4">
            <Mail className="size-5 text-primary" />
            <p className="mt-2 text-sm font-bold">إيميل</p>
            <p className="text-xs text-zinc-300">quickhireg@gmail.com</p>
          </a>
          <a href="https://wa.me/201029324783" target="_blank" rel="noreferrer" className="rounded-2xl border border-white/[0.08] bg-surface-1 p-4">
            <MessageCircle className="size-5 text-primary" />
            <p className="mt-2 text-sm font-bold">واتساب</p>
            <p className="text-xs text-zinc-300">افتح شات مع الفريق</p>
          </a>
        </div>
      </main>
    </div>
  );
}

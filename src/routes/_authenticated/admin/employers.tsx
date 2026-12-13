import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Loader2, Copy, Check, UserPlus, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/employers")({
  head: () => ({ meta: [{ title: "Employers — QuickHire Admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminEmployers,
});

function generatePassword(): string {
  const words = ["Hire", "Cairo", "Wave", "Shift", "Talent", "Bpo", "Offer", "Team"];
  const pick = () => words[Math.floor(Math.random() * words.length)];
  const digits = Math.floor(1000 + Math.random() * 9000);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${pick()}-${pick()}${digits}-${suffix}`;
}

function AdminEmployers() {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(() => generatePassword());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string; company: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setCreated(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in again to create an employer.");
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          action: "create_employer",
          company_name: companyName.trim(),
          contact_name: contactName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not create the employer account.");
      setCreated({ email: email.trim().toLowerCase(), password, company: companyName.trim() });
      setCompanyName("");
      setContactName("");
      setEmail("");
      setPassword(generatePassword());
      toast.success("Employer account created.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the employer account.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-base text-white placeholder:text-muted-foreground outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 sm:text-sm";

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
          <Building2 className="size-5 text-primary" /> Add an employer
        </h1>
        <p className="text-sm text-muted-foreground">
          Creates the sign-in and the company record in one step. The employer signs in at /employer with this email and
          password, posts roles, and sees only their own candidates.
        </p>
      </header>

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/[0.08] bg-surface-1 p-5 shadow-xl">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Company name *</span>
          <input
            className={inputCls}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Teleperformance Egypt"
            required
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Hiring contact (optional)</span>
          <input
            className={inputCls}
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Name of the person we speak to"
            autoComplete="name"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Work email *</span>
          <input
            className={inputCls}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="hr@company.com"
            required
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Temporary password *</span>
          <div className="flex gap-2">
            <input
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={10}
              required
            />
            <button
              type="button"
              onClick={() => setPassword(generatePassword())}
              className="shrink-0 rounded-xl border border-white/15 bg-surface-2 px-3 text-xs font-bold text-zinc-200 hover:text-white"
            >
              New
            </button>
          </div>
          <span className="block text-[11px] text-muted-foreground">
            At least 10 characters. Hand it to the employer over a channel you trust; they can replace it in Company Settings under "Change password" after they sign in.
          </span>
        </label>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          {busy ? "Creating account…" : "Create employer account"}
        </button>
      </form>

      {created && (
        <div className="space-y-2 rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <div className="text-sm font-bold text-white">Account created for {created.company}</div>
          <p className="text-xs text-muted-foreground">
            Shown once. Send these to the employer now; the password cannot be shown again from here.
          </p>
          <div className="rounded-xl border border-white/10 bg-surface-2 p-3 font-mono text-xs text-zinc-200">
            <div>Email: {created.email}</div>
            <div>Password: {created.password}</div>
            <div className="mt-1 text-zinc-400">Sign in: {window.location.origin}/employer</div>
          </div>
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(
                `QuickHire employer account\nSign in: ${window.location.origin}/employer\nEmail: ${created.email}\nPassword: ${created.password}`
              );
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy credentials"}
          </button>
        </div>
      )}
    </div>
  );
}

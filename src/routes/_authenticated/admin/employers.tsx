import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Loader2, Copy, Check, UserPlus, AlertTriangle, Trash2, RefreshCw } from "lucide-react";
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

  type EmployerRow = {
    id: string;
    company_name: string;
    contact_name: string | null;
    email: string | null;
    created_at: string | null;
    roles: number;
    liveRoles: number;
    applications: number;
  };
  const [employers, setEmployers] = useState<EmployerRow[]>([]);
  const [listBusy, setListBusy] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EmployerRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEmployers = useCallback(async () => {
    setListBusy(true);
    setListError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in again to see employer accounts.");
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "list_employers" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not load employer accounts.");
      setEmployers(Array.isArray(json.employers) ? json.employers : []);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Could not load employer accounts.");
    } finally {
      setListBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadEmployers();
  }, [loadEmployers]);

  async function deleteEmployer() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Your admin session expired. Sign in again and retry.");
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "delete_employer", employer_id: pendingDelete.id, cascade: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not delete the employer.");
      toast.success(
        json.warning
          ? json.warning
          : `Deleted ${json.removed}: ${json.deleted?.roles ?? 0} role(s) and ${json.deleted?.applications ?? 0} application(s).`
      );
      setPendingDelete(null);
      await loadEmployers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete the employer.");
    } finally {
      setDeleting(false);
    }
  }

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
      await loadEmployers();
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

      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-surface-1 p-5 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-white">
            Employer accounts {employers.length > 0 && <span className="text-muted-foreground">({employers.length})</span>}
          </h2>
          <button
            type="button"
            onClick={() => void loadEmployers()}
            disabled={listBusy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-surface-2 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={listBusy ? "size-3.5 animate-spin" : "size-3.5"} /> Refresh
          </button>
        </div>

        {listError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>{listError}</span>
          </div>
        )}

        {!listError && !listBusy && employers.length === 0 && (
          <p className="text-sm text-muted-foreground">No employer accounts yet.</p>
        )}

        {employers.length > 0 && (
          <ul className="divide-y divide-white/[0.06]">
            {employers.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{e.company_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{e.email || "seeded record, no login"}</div>
                  <div className="mt-0.5 text-[11px] text-zinc-400">
                    {e.roles} role{e.roles === 1 ? "" : "s"} ({e.liveRoles} live) · {e.applications} application{e.applications === 1 ? "" : "s"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDelete(e)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pendingDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Confirm employer deletion">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-surface-1 p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">Delete {pendingDelete.company_name}?</h3>
            <p className="text-sm leading-relaxed text-zinc-300">
              This removes the company, its {pendingDelete.roles} role{pendingDelete.roles === 1 ? "" : "s"} and{" "}
              {pendingDelete.applications} application{pendingDelete.applications === 1 ? "" : "s"} with their CVs and voice notes,
              and the sign-in account {pendingDelete.email || "for this company"}. It cannot be undone.
            </p>
            <p className="rounded-xl border border-white/10 bg-surface-2 px-3 py-2 font-mono text-[11px] text-zinc-400">
              {pendingDelete.company_name} · {pendingDelete.email || "no login"} · {pendingDelete.id}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="rounded-xl border border-white/15 bg-surface-2 px-4 py-2 text-xs font-bold text-zinc-200 hover:text-white disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void deleteEmployer()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 disabled:opacity-60"
              >
                {deleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                {deleting ? "Deleting…" : "Delete company and everything in it"}
              </button>
            </div>
          </div>
        </div>
      )}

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

import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Mail, KeyRound, CheckCircle2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

// Registered at module load, because the recovery event fires while the auth
// client is finishing its first parse of the link, before React mounts.
let recoverySeen = false;
supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") recoverySeen = true;
});

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset your QuickHire password" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

/**
 * Two steps in one page. Without a recovery session it asks for the address and
 * sends the email. With one, it asks for the new password and nothing else.
 * The email is sent by the auth service itself, so it needs no confirmation step.
 */
function ResetPasswordPage() {
  const [checking, setChecking] = useState(true);
  const [hasRecovery, setHasRecovery] = useState(false);
  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<"email" | "password" | null>(null);

  useEffect(() => {
    let alive = true;
    // A recovery link is the only thing that lets this page set a password. An
    // ordinary signed-in session does not, so somebody who leaves a machine
    // unlocked cannot have the password changed from here.
    const fromLink = /(^#|&)(type=recovery|access_token=)/.test(window.location.hash || "");
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setHasRecovery(fromLink || recoverySeen);
      setSignedInAs(data.session?.user?.email || null);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setHasRecovery(true);
        setChecking(false);
      }
      if (session?.user?.email) setSignedInAs(session.user.email);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function sendEmail(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      setError("That address does not look right. Check it and try again.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(value, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) throw err;
      setDone("email");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not send the email. Try again in a minute.");
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setDone("password");
      await supabase.auth.signOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not save the new password. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-16">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-white/10 bg-surface-1 p-6 sm:p-8">
        <Link to="/employer" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-white">
          <ArrowLeft className="size-3.5" /> Back to sign in
        </Link>

        <h1 className="mt-4 font-display text-2xl font-bold text-white">
          {hasRecovery ? "Choose a new password" : "Reset your password"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          {hasRecovery
            ? "Pick something you have not used here before. You will sign in with it from now on."
            : "Enter the work email on your QuickHire account and we will send you a link to set a new password."}
        </p>

        {checking ? (
          <div className="mt-8 flex items-center gap-2 text-sm text-zinc-300">
            <Loader2 className="size-4 animate-spin" /> Checking your link…
          </div>
        ) : done === "password" ? (
          <div className="mt-6 flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>Your password is changed. Sign in with the new one.</span>
          </div>
        ) : done === "email" ? (
          <div className="mt-6 space-y-3">
            <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
              <Mail className="mt-0.5 size-4 shrink-0" />
              <span>
                If that address has a QuickHire account, the email is on its way. The link works once and expires in an hour.
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Nothing after a few minutes? Check the spam folder, then ask us on WhatsApp and we will sort it out.
            </p>
          </div>
        ) : hasRecovery ? (
          <form onSubmit={savePassword} className="mt-6 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">New password</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Repeat it</span>
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary"
              />
            </label>
            {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} Save the new password
            </button>
          </form>
        ) : (
          <form onSubmit={sendEmail} className="mt-6 space-y-4">
            {signedInAs && (
              <p className="rounded-xl border border-white/10 bg-surface-2 p-3 text-xs leading-relaxed text-zinc-300">
                You are already signed in as {signedInAs}. To change the password, use Company Settings inside the
                employer portal. This page is for when you have forgotten it.
              </p>
            )}
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Work email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hr@yourcompany.com"
                autoComplete="email"
                className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary"
              />
            </label>
            {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />} Send the reset link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

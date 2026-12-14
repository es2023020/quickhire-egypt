import { useEffect, useState } from "react";
import { Mail, X, Check } from "lucide-react";

const DISMISSED_KEY = "qh_newsletter_dismissed_v1";
const ASKED_KEY = "qh_newsletter_asked_v1";

/**
 * The weekly letter, offered once.
 *
 * On a phone it sits in the page rather than over it: a fixed card would cover
 * the jobs, and covering the thing somebody came for is how you get closed
 * without being read. It asks once, it remembers being dismissed, and it never
 * comes back on that device.
 */
export function NewsletterSignup({ variant }: { variant: "inline" | "floating" }) {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "unsubscribed">("idle");
  const [message, setMessage] = useState("");
  // Whether the letter can actually reach an inbox. Until a real sender is
  // verified, the signup is not offered at all: collecting an address that will
  // never be written to is worse than not asking.
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let alive = true;
    fetch("/api/offer-page?newsletter=status", { cache: "no-store" })
      .then((res) => res.json())
      .then((body) => {
        if (alive) setEnabled(Boolean(body?.enabled));
      })
      .catch(() => {
        if (alive) setEnabled(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !enabled) return;
    if (localStorage.getItem(DISMISSED_KEY)) return;
    const asked = localStorage.getItem(ASKED_KEY);
    if (asked) return;
    // Never on the first paint: let them see the jobs first.
    const timer = window.setTimeout(() => {
      setVisible(true);
      localStorage.setItem(ASKED_KEY, "1");
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  function dismiss() {
    setVisible(false);
    if (typeof window !== "undefined") localStorage.setItem(DISMISSED_KEY, "1");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      setState("error");
      setMessage("That address does not look right. Check it and try again.");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/offer-page?newsletter=subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "We could not send the confirmation. Try again in a minute.");
      if (body?.state === "unsubscribed") {
        // Nothing was sent, and nothing was changed. Say that, and let them ask
        // for the letter back in their own words.
        setState("unsubscribed");
        setMessage("That address is not on the QuickHire letter. It was unsubscribed earlier, and nothing has been added back.");
        return;
      }
      if (body?.state !== "confirmation_sent") {
        throw new Error("We could not send the confirmation. Try again in a minute.");
      }
      setState("sent");
      setMessage("Check your inbox and press the button in the email. Nothing is added until you do.");
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "We could not send the confirmation. Try again in a minute.");
    }
  }

  async function rejoin() {
    setState("sending");
    try {
      const res = await fetch("/api/offer-page?newsletter=resubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.state !== "confirmation_sent") {
        throw new Error(body.error || "We could not send the confirmation. Try again in a minute.");
      }
      setState("sent");
      setMessage("Check your inbox and press the button in the email. Nothing is added until you do.");
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "We could not send the confirmation. Try again in a minute.");
    }
  }

  if (!enabled || !visible) return null;

  const body = (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-white">One email a week, the jobs worth your time</div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            The letter goes out on Sundays: the roles that are open and the pay as the employer wrote it. No adverts, no filler.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close newsletter signup"
          className="rounded-lg p-1 text-zinc-500 hover:bg-white/5 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>

      {state === "unsubscribed" ? (
        <div className="space-y-2 rounded-xl border border-white/10 bg-surface-2 p-3">
          <p className="text-xs leading-relaxed text-zinc-300">{message}</p>
          <button
            type="button"
            onClick={rejoin}
            className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-black hover:bg-[#c2ff47]"
          >
            Put me back on the list
          </button>
        </div>
      ) : state === "sent" ? (
        <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs leading-relaxed text-primary">
          <Check className="mt-0.5 size-4 shrink-0" />
          <span>{message}</span>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-surface-2 py-2.5 pl-10 pr-3 text-base text-white placeholder:text-muted-foreground outline-none focus:border-primary/70 sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={state === "sending"}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
            >
              {state === "sending" ? "Sending…" : "Send it"}
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-500">
            We send one email to confirm. Unsubscribe from any letter and it stops for good.
          </p>
          {state === "error" && <p role="alert" className="text-xs text-rose-300">{message}</p>}
        </form>
      )}
    </div>
  );

  if (variant === "inline") {
    return <div className="md:hidden rounded-2xl border border-white/10 bg-surface-1 p-4">{body}</div>;
  }
  return (
    <div className="hidden md:block fixed bottom-5 right-5 z-40 w-[22rem] rounded-2xl border border-white/10 bg-surface-1 p-4 shadow-2xl">
      {body}
    </div>
  );
}

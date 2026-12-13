import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, Loader2, Receipt, AlertTriangle, Settings2, Wallet } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/ledger")({
  head: () => ({
    meta: [
      { title: "Hire Ledger — QuickHire Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HireLedgerPage,
});

type Charge = {
  id: string;
  application_id: string;
  employer_id: string | null;
  company_name: string;
  currency: string;
  amount_minor: number;
  paid_minor: number;
  outstanding_minor: number;
  status: "due" | "part_paid" | "settled";
  charged_on: string;
  age_days: number;
};

type Company = {
  company: string;
  employer_id: string | null;
  currency: string;
  billed_minor: number;
  received_minor: number;
  outstanding_minor: number;
  charges: number;
  oldest_unpaid_days: number;
};

type Summary = {
  currency: string;
  totals: { billed_minor: number; received_minor: number; outstanding_minor: number; billed_this_month_minor: number };
  companies: Company[];
  charges: Charge[];
};

async function callEmployer(body: Record<string, unknown>) {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Sign in again to use the ledger.");
  const res = await fetch("/api/employer", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "The ledger did not answer. Try again.");
  return json;
}

const money = (minor: number, currency: string) =>
  `${(minor / 100).toLocaleString("en-EG", { maximumFractionDigits: 0 })} ${currency}`;

function HireLedgerPage() {
  const qc = useQueryClient();
  const [payTarget, setPayTarget] = useState<Charge | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState("");
  const [showPrices, setShowPrices] = useState(false);
  const [priceAmount, setPriceAmount] = useState("");
  const [priceCompany, setPriceCompany] = useState("");

  const summary = useQuery<Summary>({
    queryKey: ["admin", "ledger"],
    queryFn: () => callEmployer({ action: "ledger_summary" }),
  });

  const pay = useMutation({
    mutationFn: (payload: { charge_id: string; amount_minor: number; paid_on: string; reference: string }) =>
      callEmployer({ action: "ledger_record_payment", ...payload }),
    onSuccess: () => {
      toast.success("Payment recorded");
      setPayTarget(null);
      setPayAmount("");
      setPayRef("");
      qc.invalidateQueries({ queryKey: ["admin", "ledger"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not record that payment"),
  });

  const setPrice = useMutation({
    mutationFn: (payload: { amount_minor: number; employer_id?: string; note?: string }) =>
      callEmployer({ action: "ledger_set_price", ...payload }),
    onSuccess: () => {
      toast.success("Price saved. It applies to hires from now on.");
      setShowPrices(false);
      setPriceAmount("");
      setPriceCompany("");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save that price"),
  });

  const data = summary.data;
  const chargesByCompany = useMemo(() => {
    const map = new Map<string, Charge[]>();
    for (const c of data?.charges ?? []) {
      const list = map.get(c.company_name) || [];
      list.push(c);
      map.set(c.company_name, list);
    }
    return map;
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Hire ledger</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            One charge per hire, at the price that was in force that day. Payments are kept as rows, so a correction shows up instead of disappearing.
          </p>
        </div>
        <button
          onClick={() => setShowPrices((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:text-white"
        >
          <Settings2 className="size-4" /> Set the fee
        </button>
      </div>

      {showPrices && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const amount = Math.round(Number(priceAmount) * 100);
            if (!Number.isFinite(amount) || amount < 0) {
              toast.error("Enter the fee in pounds, for example 4500.");
              return;
            }
            setPrice.mutate({
              amount_minor: amount,
              employer_id: priceCompany.trim() || undefined,
              note: priceCompany.trim() ? "Company rate" : "Default rate",
            });
          }}
          className="rounded-2xl border border-white/10 bg-surface-1 p-5 space-y-3"
        >
          <div className="text-sm font-bold text-white">Fee per hire</div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            A new fee never changes a charge that already exists. Leave the company empty to set the default for everyone.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-zinc-300">
              Fee in pounds
              <input
                value={priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
                inputMode="decimal"
                placeholder="4500"
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-base text-white outline-none focus:border-primary/70 sm:text-sm"
              />
            </label>
            <label className="text-xs text-zinc-300">
              Company (optional)
              <input
                value={priceCompany}
                onChange={(e) => setPriceCompany(e.target.value)}
                placeholder="Only for one company"
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-base text-white outline-none focus:border-primary/70 sm:text-sm"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={setPrice.isPending}
                className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
              >
                {setPrice.isPending ? "Saving…" : "Save fee"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Billed", value: data ? money(data.totals.billed_minor, data.currency) : "—", icon: Receipt },
          { label: "Received", value: data ? money(data.totals.received_minor, data.currency) : "—", icon: Wallet },
          { label: "Outstanding", value: data ? money(data.totals.outstanding_minor, data.currency) : "—", icon: AlertTriangle },
          { label: "Billed this month", value: data ? money(data.totals.billed_this_month_minor, data.currency) : "—", icon: Banknote },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-white/10 bg-surface-1 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <card.icon className="size-3.5" /> {card.label}
            </div>
            <div className="mt-2 text-xl font-bold text-white">{card.value}</div>
          </div>
        ))}
      </div>

      {summary.isLoading ? (
        <div className="rounded-2xl border border-white/10 bg-surface-1 p-12 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto size-5 animate-spin" />
          <div className="mt-3">Reading the ledger…</div>
        </div>
      ) : summary.isError ? (
        <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
          {(summary.error as Error).message}
        </div>
      ) : (data?.charges.length ?? 0) === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-surface-1 p-10 text-center">
          <Receipt className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">No hires billed yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            A charge appears here the moment an employer marks someone as hired. Set the fee first, so the first hire is billed at the right price rather than at nothing.
          </p>
          <button
            onClick={() => setShowPrices(true)}
            className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-black hover:bg-[#c2ff47]"
          >
            Set the fee per hire
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {data?.companies.map((company) => {
            const charges = chargesByCompany.get(company.company) ?? [];
            return (
              <div key={company.company} className="overflow-hidden rounded-2xl border border-white/10 bg-surface-1">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
                  <div>
                    <div className="text-sm font-bold text-white">{company.company}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {company.charges} hire{company.charges === 1 ? "" : "s"} · billed {money(company.billed_minor, company.currency)} · received {money(company.received_minor, company.currency)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={company.outstanding_minor > 0 ? "text-sm font-bold text-amber-300" : "text-sm font-bold text-primary"}>
                      {company.outstanding_minor > 0 ? `${money(company.outstanding_minor, company.currency)} outstanding` : "Settled"}
                    </div>
                    {company.outstanding_minor > 0 && (
                      <div className="text-xs text-muted-foreground">
                        oldest unpaid {company.oldest_unpaid_days} day{company.oldest_unpaid_days === 1 ? "" : "s"}
                      </div>
                    )}
                  </div>
                </div>
                <div className="divide-y divide-white/5">
                  {charges.map((charge) => (
                    <div key={charge.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div className="text-zinc-300">
                        <span className="font-semibold text-white">{money(charge.amount_minor, charge.currency)}</span>
                        <span className="text-muted-foreground"> · charged {charge.charged_on}</span>
                        {charge.status === "part_paid" && (
                          <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                            {money(charge.paid_minor, charge.currency)} received
                          </span>
                        )}
                        {charge.status === "settled" && (
                          <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">Settled</span>
                        )}
                      </div>
                      {charge.status !== "settled" ? (
                        <button
                          onClick={() => {
                            setPayTarget(charge);
                            setPayAmount(String(Math.round(charge.outstanding_minor / 100)));
                          }}
                          className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
                        >
                          Record payment
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Nothing outstanding</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {payTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Record payment">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amount = Math.round(Number(payAmount) * 100);
              if (!Number.isFinite(amount) || amount <= 0) {
                toast.error("Enter the amount received, in pounds.");
                return;
              }
              pay.mutate({ charge_id: payTarget.id, amount_minor: amount, paid_on: payDate, reference: payRef.trim() });
            }}
            className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-surface-1 p-6"
          >
            <h3 className="font-display text-lg font-bold text-white">Record a payment</h3>
            <p className="text-sm text-muted-foreground">
              {payTarget.company_name} · {money(payTarget.outstanding_minor, payTarget.currency)} outstanding on a {money(payTarget.amount_minor, payTarget.currency)} charge.
            </p>
            <label className="block text-xs text-zinc-300">
              Amount received (pounds)
              <input
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                inputMode="decimal"
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-base text-white outline-none focus:border-primary/70 sm:text-sm"
              />
            </label>
            <label className="block text-xs text-zinc-300">
              Date received
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-base text-white outline-none focus:border-primary/70 sm:text-sm"
              />
            </label>
            <label className="block text-xs text-zinc-300">
              Reference (optional)
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Transfer number, cheque, note"
                className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-base text-white outline-none focus:border-primary/70 sm:text-sm"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-xl border border-white/15 bg-surface-2 px-4 py-2 text-sm font-semibold text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pay.isPending}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
              >
                {pay.isPending ? "Saving…" : "Record payment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

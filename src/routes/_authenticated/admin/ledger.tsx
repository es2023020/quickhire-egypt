import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Receipt, AlertTriangle, Settings2, Wallet, CalendarClock, Table2 } from "lucide-react";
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
  status: "due" | "part_paid" | "settled" | "unpriced";
  charged_on: string;
  age_days: number;
  started_on: string | null;
  commission_category: "CS" | "Telesales" | null;
  payout_terms_days: number | null;
  payout_expected_on: string | null;
  payout_expected_by: string | null;
  payout_note: string | null;
  payout_state: "settled" | "expected_later" | "should_have_landed" | null;
  candidate_name: string;
  role_title: string;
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
  needs_migration?: boolean;
  totals: {
    billed_minor: number;
    received_minor: number;
    outstanding_minor: number;
    billed_this_month_minor: number;
    landing_in_30_minor: number;
    overdue_minor: number;
    overdue_count: number;
    unpriced_count: number;
    hires: number;
  };
  companies: Company[];
  charges: Charge[];
};

type Rate = {
  offer_id: string;
  slug: string;
  title: string;
  company: string;
  language: string | null;
  status: string;
  amount_minor: number | null;
  currency: string;
  category: "CS" | "Telesales" | null;
  terms_days: number | null;
  sheet_row: string | null;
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

// A date stored as YYYY-MM-DD read as that day, not shifted by the browser's zone.
const day = (value: string | null) => {
  if (!value) return "";
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

function payoutLabel(charge: Charge) {
  if (!charge.payout_expected_on) return "No date: this hire has no rate yet";
  if (charge.payout_expected_by && charge.payout_expected_by !== charge.payout_expected_on) {
    return `Expected ${day(charge.payout_expected_on)} – ${day(charge.payout_expected_by)}`;
  }
  return `Expected ${day(charge.payout_expected_on)}`;
}

function HireLedgerPage() {
  const qc = useQueryClient();
  const [payTarget, setPayTarget] = useState<Charge | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState("");
  const [showPrices, setShowPrices] = useState(false);
  const [priceAmount, setPriceAmount] = useState("");
  const [priceCompany, setPriceCompany] = useState("");
  const [showRates, setShowRates] = useState(false);
  const [ratesOnlyMissing, setRatesOnlyMissing] = useState(true);
  const [draft, setDraft] = useState<Record<string, { amount: string; category: "CS" | "Telesales"; terms: string }>>({});

  const summary = useQuery<Summary>({
    queryKey: ["admin", "ledger"],
    queryFn: () => callEmployer({ action: "ledger_summary" }),
  });

  const rates = useQuery<{ rates: Rate[]; needs_migration?: boolean }>({
    queryKey: ["admin", "ledger", "rates"],
    queryFn: () => callEmployer({ action: "ledger_commissions" }),
    enabled: showRates,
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

  const setStart = useMutation({
    mutationFn: (payload: { charge_id: string; started_on: string }) =>
      callEmployer({ action: "ledger_set_start_date", ...payload }),
    onSuccess: () => {
      toast.success("Start date saved. The expected date moved with it.");
      qc.invalidateQueries({ queryKey: ["admin", "ledger"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save that start date"),
  });

  const setRate = useMutation({
    mutationFn: (payload: { offer_id: string; amount_minor: number; category: string; terms_days: number; sheet_row?: string }) =>
      callEmployer({ action: "ledger_set_commission", ...payload }),
    onSuccess: (res: { repriced_charges?: number }) => {
      toast.success(
        res?.repriced_charges
          ? `Rate saved. ${res.repriced_charges} hire${res.repriced_charges === 1 ? "" : "s"} that had no amount now carry it.`
          : "Rate saved. It applies to hires from now on.",
      );
      qc.invalidateQueries({ queryKey: ["admin", "ledger"] });
      qc.invalidateQueries({ queryKey: ["admin", "ledger", "rates"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save that rate"),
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

  const rateRows = useMemo(() => {
    const rows = rates.data?.rates ?? [];
    return ratesOnlyMissing ? rows.filter((r) => r.amount_minor === null) : rows;
  }, [rates.data, ratesOnlyMissing]);

  const ratesByCompany = useMemo(() => {
    const map = new Map<string, Rate[]>();
    for (const r of rateRows) {
      const list = map.get(r.company) || [];
      list.push(r);
      map.set(r.company, list);
    }
    return map;
  }, [rateRows]);

  const draftFor = (r: Rate) =>
    draft[r.offer_id] ?? {
      amount: r.amount_minor === null ? "" : String(Math.round(r.amount_minor / 100)),
      category: (r.category ?? "CS") as "CS" | "Telesales",
      terms: r.terms_days === null ? "30" : String(r.terms_days),
    };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Hire ledger</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            One charge per hire, at the commission that was in force that day. Payments are kept as rows, so a correction shows up instead of disappearing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowRates((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:text-white"
          >
            <Table2 className="size-4" /> Rate card
          </button>
          <button
            onClick={() => setShowPrices((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:text-white"
          >
            <Settings2 className="size-4" /> Set the fee
          </button>
        </div>
      </div>

      {showRates && (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-surface-1 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white">Commission per offer</div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                What QuickHire receives for a hire on that offer. CS pays after the wait, then 45 to 60 days to transfer. Telesales pays at the end of the wait.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input type="checkbox" checked={ratesOnlyMissing} onChange={(e) => setRatesOnlyMissing(e.target.checked)} className="rounded" />
              Only offers without a rate
            </label>
          </div>

          {rates.data?.needs_migration && (
            <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              No commission table yet. Run the commissions SQL in the Supabase SQL editor and reload: the 44 Catalyst rows will fill this list.
            </div>
          )}

          {rates.isLoading ? (
            <div className="py-6 text-center text-sm text-muted-foreground"><Loader2 className="mx-auto size-4 animate-spin" /></div>
          ) : rates.isError ? (
            <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              {(rates.error as Error).message}
            </div>
          ) : rateRows.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              {ratesOnlyMissing ? "Every offer carries a rate." : "No offers yet."}
            </p>
          ) : (
            <div className="space-y-4">
              {[...ratesByCompany.entries()].map(([company, rows]) => (
                <div key={company} className="overflow-hidden rounded-xl border border-white/10">
                  <div className="bg-surface-2 px-4 py-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{company}</div>
                  <div className="divide-y divide-white/5">
                    {rows.map((r) => {
                      const d = draftFor(r);
                      return (
                        <div key={r.offer_id} className="flex flex-wrap items-end gap-2 px-4 py-3 text-sm">
                          <div className="min-w-[180px] flex-1">
                            <div className="text-zinc-200">{r.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {r.language || "—"} · {r.status.replace("_", " ")}
                              {r.sheet_row ? ` · sheet: ${r.sheet_row}` : ""}
                            </div>
                          </div>
                          <label className="text-xs text-zinc-400">
                            EGP
                            <input
                              value={d.amount}
                              onChange={(e) => setDraft((s) => ({ ...s, [r.offer_id]: { ...d, amount: e.target.value } }))}
                              inputMode="decimal"
                              placeholder="not set"
                              className="mt-1 block w-24 rounded-lg border border-white/10 bg-surface-2 px-2 py-1.5 text-sm text-white outline-none focus:border-primary/70"
                            />
                          </label>
                          <label className="text-xs text-zinc-400">
                            Pays
                            <select
                              value={d.category}
                              onChange={(e) => setDraft((s) => ({ ...s, [r.offer_id]: { ...d, category: e.target.value as "CS" | "Telesales" } }))}
                              className="mt-1 block rounded-lg border border-white/10 bg-surface-2 px-2 py-1.5 text-sm text-white outline-none focus:border-primary/70"
                            >
                              <option value="CS">CS</option>
                              <option value="Telesales">Telesales</option>
                            </select>
                          </label>
                          <label className="text-xs text-zinc-400">
                            Wait (days)
                            <input
                              value={d.terms}
                              onChange={(e) => setDraft((s) => ({ ...s, [r.offer_id]: { ...d, terms: e.target.value } }))}
                              inputMode="numeric"
                              className="mt-1 block w-20 rounded-lg border border-white/10 bg-surface-2 px-2 py-1.5 text-sm text-white outline-none focus:border-primary/70"
                            />
                          </label>
                          <button
                            onClick={() => {
                              const amount = Math.round(Number(d.amount) * 100);
                              const terms = Number(d.terms);
                              if (!Number.isFinite(amount) || amount < 0) return toast.error("Enter the commission in pounds.");
                              if (!Number.isFinite(terms) || terms < 0) return toast.error("Enter the wait in days.");
                              setRate.mutate({ offer_id: r.offer_id, amount_minor: amount, category: d.category, terms_days: Math.round(terms), sheet_row: r.sheet_row ?? undefined });
                            }}
                            disabled={setRate.isPending}
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-black hover:bg-[#c2ff47] disabled:opacity-60"
                          >
                            Save
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
            A commission on the offer wins over this fee. This is the fallback for an offer with no commission, and a new fee never changes a charge that already exists.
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

      {data?.needs_migration && (
        <div role="alert" className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          The commission SQL has not been run on this database yet, so the ledger is showing the old amounts without their dates. Paste the file into the Supabase SQL editor, then reload this page.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Expected", value: data ? money(data.totals.billed_minor, data.currency) : "—", icon: Receipt },
          { label: "Received", value: data ? money(data.totals.received_minor, data.currency) : "—", icon: Wallet },
          { label: "Outstanding", value: data ? money(data.totals.outstanding_minor, data.currency) : "—", icon: AlertTriangle },
          { label: "Landing in 30 days", value: data ? money(data.totals.landing_in_30_minor, data.currency) : "—", icon: CalendarClock },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-white/10 bg-surface-1 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <card.icon className="size-3.5" /> {card.label}
            </div>
            <div className="mt-2 text-xl font-bold text-white">{card.value}</div>
          </div>
        ))}
      </div>

      {data && (data.totals.overdue_count > 0 || data.totals.unpriced_count > 0) && (
        <div className="flex flex-wrap gap-3 text-xs">
          {data.totals.overdue_count > 0 && (
            <span className="rounded-full bg-amber-500/15 px-3 py-1 font-semibold text-amber-300">
              {data.totals.overdue_count} hire{data.totals.overdue_count === 1 ? "" : "s"} past their expected date · {money(data.totals.overdue_minor, data.currency)}
            </span>
          )}
          {data.totals.unpriced_count > 0 && (
            <span className="rounded-full bg-rose-500/15 px-3 py-1 font-semibold text-rose-300">
              {data.totals.unpriced_count} hire{data.totals.unpriced_count === 1 ? "" : "s"} with no rate yet
            </span>
          )}
        </div>
      )}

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
            A charge appears here the moment an employer marks someone as hired, at the commission the offer carries. Check the rate card first, so the first hire is billed at the right amount rather than at nothing.
          </p>
          <button
            onClick={() => setShowRates(true)}
            className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-black hover:bg-[#c2ff47]"
          >
            Open the rate card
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
                      {company.charges} hire{company.charges === 1 ? "" : "s"} · expected {money(company.billed_minor, company.currency)} · received {money(company.received_minor, company.currency)}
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
                    <div key={charge.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
                      <div className="min-w-[240px] flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">
                            {charge.candidate_name || "Candidate"}
                          </span>
                          {charge.role_title && <span className="text-xs text-muted-foreground">· {charge.role_title}</span>}
                          {charge.commission_category && (
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-300">
                              {charge.commission_category}
                            </span>
                          )}
                          {charge.status === "unpriced" && (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-300">
                              No rate yet
                            </span>
                          )}
                          {charge.payout_state === "should_have_landed" && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                              Should have landed
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-zinc-300">
                          <span className="font-semibold text-white">{money(charge.amount_minor, charge.currency)}</span>
                          <span className="text-muted-foreground"> · charged {day(charge.charged_on)}</span>
                          {charge.status === "part_paid" && (
                            <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                              {money(charge.paid_minor, charge.currency)} received
                            </span>
                          )}
                          {charge.status === "settled" && (
                            <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">Settled</span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {payoutLabel(charge)}
                          {charge.payout_note ? ` · ${charge.payout_note}` : ""}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Start date
                          <input
                            type="date"
                            value={charge.started_on ?? ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (!value) return;
                              setStart.mutate({ charge_id: charge.id, started_on: value });
                            }}
                            className="mt-1 block rounded-lg border border-white/10 bg-surface-2 px-2 py-1.5 text-xs text-white outline-none focus:border-primary/70"
                          />
                        </label>
                        {charge.status !== "settled" && charge.status !== "unpriced" ? (
                          <button
                            onClick={() => {
                              setPayTarget(charge);
                              setPayAmount(String(Math.round(charge.outstanding_minor / 100)));
                            }}
                            className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
                          >
                            Record payment
                          </button>
                        ) : charge.status === "settled" ? (
                          <span className="text-xs text-muted-foreground">Nothing outstanding</span>
                        ) : (
                          <span className="text-xs text-rose-300">Set its rate on the rate card</span>
                        )}
                      </div>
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

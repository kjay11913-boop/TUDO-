"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Loader2, ScanLine } from "lucide-react";
import { calculateMerchantReward, calculateQuote } from "@/lib/rails";
import { RAIL_LABELS, QR_RAILS } from "@/lib/constants";
import type { PayPageData } from "@/lib/dto";
import type { Rail } from "@/lib/constants";
import { formatKes, kesInputToMinor, minorToKesInput } from "@/lib/money";
import { cn } from "@/lib/cn";
import type { PaymentReceiptDTO } from "@/lib/dto";

type PayManagerProps = {
  data: PayPageData;
  initialTab?: "rent" | "utilities" | "scan";
  initialMerchantSlug?: string | null;
};

type ResultState = {
  ok: boolean;
  duplicate?: boolean;
  receipt?: PaymentReceiptDTO;
  reward?: unknown;
  merchant?: unknown;
  quote?: unknown;
  obligation?: unknown;
  message?: string;
  error?: string;
};

export function PayManager({ data, initialTab = "rent", initialMerchantSlug = null }: PayManagerProps) {
  const [tab, setTab] = useState<"rent" | "utilities" | "scan">(initialTab);
  const [propertyId, setPropertyId] = useState(data.rentOptions[0]?.property.id ?? "");
  const [amountInput, setAmountInput] = useState(() => {
    const first = data.rentOptions[0]?.property;
    return first ? minorToKesInput(first.monthlyRentMinor) : "1000";
  });
  const [rail, setRail] = useState<Rail>("MPESA");
  const [obligationId, setObligationId] = useState(data.bills[0]?.id ?? "");
  const [merchantId, setMerchantId] = useState(() => {
    const slug = initialMerchantSlug ?? data.defaultMerchantSlug;
    if (slug) {
      const match = data.merchants.find((merchant) => merchant.slug === slug);
      if (match) return match.id;
    }
    return data.merchants[0]?.id ?? "";
  });
  const [scanAmountInput, setScanAmountInput] = useState("1000");
  const [result, setResult] = useState<ResultState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedRentOption = data.rentOptions.find((option) => option.property.id === propertyId);
  const selectedObligation = data.bills.find((bill) => bill.id === obligationId) ?? null;
  const amountMinor =
    tab === "rent"
      ? kesInputToMinor(amountInput)
      : tab === "scan"
        ? kesInputToMinor(scanAmountInput)
        : selectedObligation
          ? selectedObligation.amountDueMinor
          : null;
  const selectedMerchant = data.merchants.find((merchant) => merchant.id === merchantId) ?? null;

  const quote = useMemo(() => {
    if (tab !== "rent" && tab !== "utilities") return null;
    if (amountMinor === null) return null;
    return calculateQuote({
      kind: tab === "rent" ? "RENT" : "UTILITY",
      amountMinor: amountMinor ?? 0,
      rail,
      billCreditMinor: data.rewards.billCreditMinor,
    });
  }, [tab, amountMinor, rail, data.rewards.billCreditMinor]);

  const merchantReward = useMemo(() => {
    if (tab !== "scan" || !selectedMerchant || amountMinor === null) return null;
    return calculateMerchantReward(amountMinor, selectedMerchant.earnMultiplier);
  }, [tab, selectedMerchant, amountMinor]);

  function switchTab(next: "rent" | "utilities" | "scan") {
    setTab(next);
    if (next === "scan") setRail("MPESA");
    setResult(null);
    setError(null);
  }

  async function submitRent() {
    if (amountMinor === null) return setError("Enter a valid KES amount.");
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/payments/rent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          amountMinor,
          rail,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; duplicate?: boolean; receipt?: PaymentReceiptDTO; quote?: unknown; reward?: unknown }
        | null;
      if (!res.ok || !body?.ok) {
        setError((body as { error?: { message?: string } } | null)?.error?.message ?? "Rent payment failed.");
        return;
      }
      setResult({ ok: true, duplicate: body.duplicate, receipt: body.receipt, quote: body.quote, reward: body.reward });
    } catch {
      setError("Rent payment failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitUtility() {
    if (!obligationId) return setError("Choose a bill first.");
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/payments/utility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          obligationId,
          rail,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; duplicate?: boolean; receipt?: PaymentReceiptDTO; quote?: unknown; obligation?: unknown }
        | null;
      if (!res.ok || !body?.ok) {
        setError((body as { error?: { message?: string } } | null)?.error?.message ?? "Utility payment failed.");
        return;
      }
      setResult({ ok: true, duplicate: body.duplicate, receipt: body.receipt, quote: body.quote, obligation: body.obligation });
    } catch {
      setError("Utility payment failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitScan() {
    if (!selectedMerchant || amountMinor === null) return setError("Choose a merchant and enter a valid KES amount.");
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/payments/ke-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedMerchant.id,
          amountMinor,
          rail: rail === "BANK" ? "MPESA" : rail,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; duplicate?: boolean; receipt?: PaymentReceiptDTO; reward?: unknown; merchant?: unknown }
        | null;
      if (!res.ok || !body?.ok) {
        setError((body as { error?: { message?: string } } | null)?.error?.message ?? "Neighborhood payment failed.");
        return;
      }
      setResult({ ok: true, duplicate: body.duplicate, receipt: body.receipt, reward: body.reward, merchant: body.merchant });
    } catch {
      setError("Neighborhood payment failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-maroon">Pay &amp; Scan</p>
          <h1 className="display mt-1.5 text-4xl text-ink">Move money, pay rent, or earn nearby.</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            Fee-free rails for rent and utilities, and zero-hardware KE-QR payments at verified
            merchants.
          </p>
        </div>
      </div>

      <div className="inline-flex rounded-full border border-sand bg-cream p-1">
        {(
          [
            ["rent", "Rent"],
            ["utilities", "Utilities"],
            ["scan", "Scan KE-QR"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => switchTab(value)}
            className={cn(
              "rounded-full px-5 py-2.5 text-[13px] font-extrabold transition",
              tab === value ? "bg-maroon text-cream" : "text-muted hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Rent tab */}
      {tab === "rent" && (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="card p-6 sm:p-7">
            <h2 className="display text-2xl text-ink">Pay rent</h2>
            <p className="mt-1 text-[13px] text-muted">
              Choose a property and rail. M-Pesa and bank transfers stay fee-free.
            </p>
            <div className="mt-6 grid gap-5">
              <div>
                <label className="label">Property</label>
                <select
                  className="input"
                  value={propertyId}
                  onChange={(event) => setPropertyId(event.target.value)}
                >
                  {data.rentOptions.map((option) => (
                    <option key={option.property.id} value={option.property.id}>
                      {option.property.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Amount (KES)</label>
                <input
                  className="input tabular"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(event) => setAmountInput(event.target.value)}
                />
              </div>
              <div>
                <label className="label">Rail</label>
                <select
                  className="input"
                  value={rail}
                  onChange={(event) => setRail(event.target.value as Rail)}
                >
                  {(Object.keys(RAIL_LABELS) as Rail[]).map((option) => (
                    <option key={option} value={option}>
                      {RAIL_LABELS[option]}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void submitRent()}
                disabled={busy || amountMinor === null}
                className="btn btn-primary"
              >
                {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
                Submit rent payment
              </button>
            </div>
          </section>

          <section className="card p-6 sm:p-7">
            <h2 className="display text-2xl text-ink">Live quote</h2>
            <p className="mt-1 text-[13px] text-muted">This is a client-side preview using the real pricing rules.</p>
            {quote ? (
              <div className="mt-5 space-y-3 rounded-[24px] border border-sand/80 bg-cream p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Payment amount</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(quote.amountMinor)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Tudo fee</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(quote.feeMinor)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Total before bill credit</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(quote.totalBeforeCreditMinor)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Bill credit applied</span>
                  <span className="tabular font-extrabold text-ink">-{formatKes(quote.creditAppliedMinor)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">You pay</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(quote.memberPayableMinor)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Rent points earned</span>
                  <span className="tabular font-extrabold text-gold-deep">{quote.pointsEarn} pts</span>
                </div>
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted">Enter a valid amount to see a quote.</p>
            )}
            <div className="mt-5 rounded-[24px] border border-sand/80 bg-cream p-5">
              <p className="eyebrow text-muted">Fee policy</p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Residential rails (M-Pesa, bank) are fee-free. The Tudo Card carries a 1.5% cost-recovery
                fee, shown before you confirm.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* Utilities tab */}
      {tab === "utilities" && (
        <section className="card p-6 sm:p-7">
          <h2 className="display text-2xl text-ink">Pay utilities</h2>
          <p className="mt-1 text-[13px] text-muted">
            Bills are paid at their exact amount. M-Pesa or bank transfer is fee-free.
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label">Bill</label>
              <select
                className="input"
                value={obligationId}
                onChange={(event) => setObligationId(event.target.value)}
              >
                {data.bills.map((bill) => (
                  <option key={bill.id} value={bill.id}>
                    {bill.providerName} · {bill.periodLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Rail</label>
              <select
                className="input"
                value={rail}
                onChange={(event) => setRail(event.target.value as Rail)}
              >
                {(Object.keys(RAIL_LABELS) as Rail[]).map((option) => (
                  <option key={option} value={option}>
                    {RAIL_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void submitUtility()}
            disabled={busy || !obligationId}
            className="btn btn-primary mt-6"
          >
            {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
            Pay utility bill
          </button>
        </section>
      )}

      {/* Scan tab */}
      {tab === "scan" && (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="card p-6 sm:p-7">
            <h2 className="display text-2xl text-ink">Pay a merchant with KE-QR</h2>
            <p className="mt-1 text-[13px] text-muted">
              Pick a verified merchant inside the 2 km ring. You pay the sticker amount; the merchant
              funds the points.
            </p>
            <div className="mt-6 grid gap-5">
              <div>
                <label className="label">Merchant</label>
                <select
                  className="input"
                  value={merchantId}
                  onChange={(event) => setMerchantId(event.target.value)}
                >
                  {data.merchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name} ({merchant.distanceLabel})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Amount (KES)</label>
                <input
                  className="input tabular"
                  inputMode="decimal"
                  value={scanAmountInput}
                  onChange={(event) => setScanAmountInput(event.target.value)}
                />
              </div>
              <div>
                <label className="label">Rail</label>
                <select
                  className="input"
                  value={rail}
                  onChange={(event) => setRail(event.target.value as Rail)}
                >
                  {QR_RAILS.map((option) => (
                    <option key={option} value={option}>
                      {option === "MPESA" ? "M-Pesa" : "Tudo Card (external)"}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void submitScan()}
                disabled={busy || !selectedMerchant || amountMinor === null}
                className="btn btn-primary"
              >
                {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
                Submit neighborhood payment
              </button>
            </div>
          </section>

          <section className="card p-6 sm:p-7">
            <h2 className="display text-2xl text-ink">Merchant economics</h2>
            <p className="mt-1 text-[13px] text-muted">Member pays the sticker amount. The merchant funds points and fees.</p>
            {selectedMerchant && merchantReward ? (
              <div className="mt-5 space-y-3 rounded-[24px] border border-sand/80 bg-cream p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Merchant</span>
                  <span className="text-sm font-bold text-ink">{selectedMerchant.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Sticker amount</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(amountMinor ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Points earned</span>
                  <span className="tabular font-extrabold text-gold-deep">
                    {merchantReward.points} pts ({selectedMerchant.earnMultiplier}×)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Network fee (2.5%)</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(merchantReward.networkFeeMinor)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">Merchant payout</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(merchantReward.merchantPayoutMinor)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted">Choose a merchant to see the economics.</p>
            )}
          </section>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-clay/25 bg-clay-soft px-4 py-3 text-[13px] font-semibold text-clay"
        >
          {error}
        </p>
      ) : null}

      {result ? (
        <section className="card p-6 sm:p-7">
          <div className="flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-sage" />
            <h2 className="display text-2xl text-ink">
              {result.duplicate ? "Already recorded" : "Payment recorded"}
            </h2>
          </div>
          {result.receipt ? (
            <div className="mt-5 space-y-3 rounded-[24px] border border-sand/80 bg-cream p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold text-ink">{result.receipt.description}</p>
                <span className="chip chip-neutral">{result.receipt.status}</span>
              </div>
              <div className="grid gap-2 text-[13px] sm:grid-cols-2">
                <div className="flex justify-between">
                  <span className="text-muted">Reference</span>
                  <span className="tabular font-semibold text-ink">{result.receipt.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Rail</span>
                  <span className="tabular font-semibold text-ink">{result.receipt.rail}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Total</span>
                  <span className="tabular font-extrabold text-ink">{formatKes(result.receipt.totalMinor)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Points delta</span>
                  <span className="tabular font-semibold text-ink">{result.receipt.pointsDelta} pts</span>
                </div>
              </div>
            </div>
          ) : null}
          {result.reward ? (
            <div className="mt-4 rounded-[24px] border border-gold/30 bg-gold-soft/70 p-5 text-[13px] leading-relaxed text-gold-deep">
              <p className="font-bold">A new reward lot was created:</p>
              <ul className="mt-1 list-disc pl-5">
                <li>{(result.reward as { title?: string }).title ?? "Reward"}</li>
                <li>{(result.reward as { points?: number }).points ?? 0} TudoPoints (PENDING, matures later)</li>
              </ul>
            </div>
          ) : null}
          {result.merchant ? (
            <p className="mt-4 text-[13px] text-muted">
              Paid at <strong className="text-ink">{(result.merchant as { name?: string }).name}</strong>.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

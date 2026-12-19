"use client";

import { useState } from "react";
import { Eye, Snowflake, Unlock } from "lucide-react";
import { TudoCardVisual, type RevealedCardDetails } from "./TudoCard";
import type { CardPageData } from "@/lib/dto";
import { formatKes, formatNumber } from "@/lib/money";
import { cn } from "@/lib/cn";
import { SectionCard } from "@/components/ui";

type CardManagerProps = {
  data: CardPageData;
};

export function CardManager({ data }: CardManagerProps) {
  const [variant, setVariant] = useState<"virtual" | "physical">(
    data.card.product.toLowerCase().includes("virtual") ? "virtual" : "physical",
  );
  const [flipped, setFlipped] = useState(false);
  const [revealed, setRevealed] = useState<RevealedCardDetails | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function toggleFreeze() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/card", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frozen: !data.card.frozen }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; card?: CardPageData["card"] }
        | null;
      if (!res.ok || !body?.ok || !body.card) {
        const error = (body as { error?: { message?: string } } | null)?.error?.message;
        setMessage(error ?? "Could not update the card.");
        return;
      }
      setMessage(null);
    } catch {
      setMessage("Could not update the card.");
    } finally {
      setBusy(false);
    }
  }

  async function revealDetails() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/card/reveal", { method: "POST" });
      const body = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            details?: RevealedCardDetails;
            pan?: string;
            cvv?: string;
            expiry?: string;
            last4?: string;
            demo?: boolean;
            notice?: string;
          }
        | null;
      if (!res.ok || !body?.ok || !body.pan || !body.cvv || !body.expiry) {
        const error = (body as { error?: { message?: string } } | null)?.error?.message;
        setMessage(error ?? "Could not reveal the card.");
        return;
      }
      setRevealed({
        pan: body.pan as string,
        cvv: body.cvv as string,
        expiry: body.expiry as string,
        last4: body.last4 ?? data.card.last4,
        demo: body.demo ?? true,
        notice: body.notice ?? "Demo card details — no real card is issued.",
      });
      setMessage(null);
    } catch {
      setMessage("Could not reveal the card.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow text-maroon">Tudo Card</p>
          <h1 className="display mt-1.5 text-4xl text-ink">Card controls</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            Preview the matte maroon card, flip it to see the back, and reveal the demo PAN/CVV only
            when the card is not frozen.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-sand bg-cream p-1">
            {(["virtual", "physical"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setVariant(option)}
                className={cn(
                  "rounded-full px-4 py-2 text-[12.5px] font-extrabold transition",
                  variant === option ? "bg-maroon text-cream" : "text-muted hover:text-ink",
                )}
              >
                {option === "virtual" ? "Virtual" : "Physical"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFlipped((value) => !value)}
            className="btn btn-secondary btn-sm"
          >
            {flipped ? "See front" : "See back"}
          </button>
          <button
            type="button"
            onClick={() => void toggleFreeze()}
            disabled={busy}
            className="btn btn-soft btn-sm"
          >
            {data.card.frozen ? (
              <Unlock aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Snowflake aria-hidden="true" className="h-4 w-4" />
            )}
            {data.card.frozen ? "Unfreeze card" : "Freeze card"}
          </button>
          <button
            type="button"
            onClick={() => void revealDetails()}
            disabled={busy || data.card.frozen}
            className="btn btn-primary btn-sm"
          >
            <Eye aria-hidden="true" className="h-4 w-4" />
            Reveal demo details
          </button>
        </div>
      </div>

      {message ? (
        <p
          role="status"
          className="rounded-2xl border border-sand bg-cream px-4 py-3 text-[13px] font-semibold text-ink"
        >
          {message}
        </p>
      ) : null}
      {data.card.frozen ? (
        <p className="rounded-2xl border border-sand bg-cream/70 px-4 py-3 text-[13px] font-semibold text-muted">
          This card is frozen: payments are blocked and PAN/CVV cannot be revealed. Unfreeze it above
          to reveal demo details.
        </p>
      ) : null}

      <div className="max-w-[560px]">
        <TudoCardVisual
          last4={data.card.last4}
          expiry={data.card.expiry}
          variant={variant}
          frozen={data.card.frozen}
          flipped={flipped}
          revealed={revealed}
          interactive
          onFlip={() => setFlipped((value) => !value)}
          ariaLabel={flipped ? "Show the front of the Tudo Card" : "Flip the Tudo Card to see the back"}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[24px] border border-sand/80 bg-cream p-5 shadow-soft">
          <p className="eyebrow text-muted">Card spend</p>
          <p className="mt-2.5 text-[2rem] leading-none font-bold tabular text-ink">
            {formatKes(data.cardSpendMinor)}
          </p>
          <p className="mt-2 text-[12px] leading-snug text-muted">
            {formatNumber(data.cardTransactionsCount)} card payments
          </p>
        </div>
        <div className="rounded-[24px] border border-sand/80 bg-cream p-5 shadow-soft">
          <p className="eyebrow text-muted">Card status</p>
          <p className="mt-2.5 text-[2rem] leading-none font-bold tabular text-ink">
            {data.card.status}
          </p>
          <p className="mt-2 text-[12px] leading-snug text-muted">{data.card.product} card</p>
        </div>
        <div className="rounded-[24px] border border-sand/80 bg-cream p-5 shadow-soft">
          <p className="eyebrow text-muted">TudoPoints</p>
          <p className="mt-2.5 text-[2rem] leading-none font-bold tabular text-ink">
            {formatNumber(data.rewards.spendable)}
          </p>
          <p className="mt-2 text-[12px] leading-snug text-muted">
            spendable · worth {formatKes(data.rewards.spendableValueMinor)}
          </p>
        </div>
        <div className="rounded-[24px] border border-sand/80 bg-cream p-5 shadow-soft">
          <p className="eyebrow text-muted">Pending points</p>
          <p className="mt-2.5 text-[2rem] leading-none font-bold tabular text-ink">
            {formatNumber(data.rewards.pending)}
          </p>
          <p className="mt-2 text-[12px] leading-snug text-muted">maturing soon</p>
        </div>
      </div>

      <SectionCard
        eyebrow="Card activity"
        title="Recent card payments"
      >
        {data.recentCardTransactions.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No payments have used this Tudo Card yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.recentCardTransactions.map((tx) => (
              <li key={tx.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-ink">{tx.description}</p>
                  <span className="chip chip-neutral">{tx.rail}</span>
                </div>
                <p className="mt-1 text-[12.5px] text-muted">
                  {new Date(tx.createdAt).toLocaleString("en-KE")}
                </p>
                <p className="mt-2 text-[13px] font-semibold text-ink-2 tabular">
                  {formatKes(tx.totalMinor)} ·{" "}
                  {tx.pointsDelta > 0 ? `${tx.pointsDelta} pts` : "no points"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}

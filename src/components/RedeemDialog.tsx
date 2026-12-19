"use client";

import { useState } from "react";
import { Gift } from "lucide-react";
import { MIN_REDEMPTION_POINTS } from "@/lib/constants";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";

type RedeemDialogProps = {
  available: number;
  onClose: () => void;
};

export function RedeemDialog({ available, onClose }: RedeemDialogProps) {
  const router = useRouter();
  const [points, setPoints] = useState(MIN_REDEMPTION_POINTS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const value = Number(points);
    if (!Number.isInteger(value) || value < MIN_REDEMPTION_POINTS) {
      setError(`Redeem at least ${MIN_REDEMPTION_POINTS} TudoPoints.`);
      return;
    }
    if (value > available) {
      setError(`You only have ${available} spendable TudoPoints.`);
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/rewards/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points: value }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; redemption?: { id?: string; points?: number; valueMinor?: number; remainingMinor?: number; status?: string; createdAt?: string }; error?: { message?: string } }
        | null;
      if (!res.ok || !body?.ok || !body.redemption) {
        setError(body?.error?.message ?? "Redemption failed.");
        return;
      }
      setMessage(
        `Redeemed ${body.redemption.points} TudoPoints for ${(body.redemption.valueMinor ?? 0) / 100} KES of bill credit.`,
      );
      router.refresh();
    } catch {
      setError("Redemption failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[420px] rounded-[28px] border border-sand bg-cream p-6 shadow-lift">
        <div className="flex items-center gap-2">
          <span className="icon-tile bg-maroon-soft text-maroon">
            <Gift aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="display text-2xl text-ink">Redeem TudoPoints</h2>
            <p className="text-[12.5px] text-muted">Convert spendable points into bill credit at KES 1 each.</p>
          </div>
        </div>
        <div className="mt-5">
          <label className="label" htmlFor="redeem-points">
            Points to redeem (min {MIN_REDEMPTION_POINTS})
          </label>
          <input
            id="redeem-points"
            className="input tabular"
            type="number"
            min={MIN_REDEMPTION_POINTS}
            max={available}
            value={points}
            onChange={(event) => setPoints(Number(event.target.value))}
          />
          <p className="mt-1.5 text-[11.5px] font-semibold text-muted">
            Available: {available} spendable points
          </p>
        </div>
        {error ? (
          <p role="alert" className="mt-4 rounded-2xl border border-clay/25 bg-clay-soft px-4 py-3 text-[13px] font-semibold text-clay">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="mt-4 rounded-2xl border border-sage/20 bg-sage-soft px-4 py-3 text-[13px] font-semibold text-sage-deep">
            {message}
          </p>
        ) : null}
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy}
            className="btn btn-primary flex-1"
          >
            {busy ? "Redeeming…" : "Redeem points"}
          </button>
        </div>
      </div>
    </div>
  );
}

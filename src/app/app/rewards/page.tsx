import type { Metadata } from "next";
import { Gift, TrendingUp, Wallet } from "lucide-react";
import { KpiCard, SectionCard, StatusPill } from "@/components/ui";
import { RedeemButton } from "@/components/RedeemButton";
import type { RewardsPageData } from "@/lib/dto";
import { CATEGORY_META } from "@/lib/constants";
import { formatKes, formatNumber } from "@/lib/money";
import { requireUser } from "@/lib/auth";
import { getRewardsPageData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Rewards",
  description: "TudoPoints lots, neighborhood merchants, aggregate metrics, and redemptions.",
};

export default async function RewardsPage() {
  const user = await requireUser();
  const data: RewardsPageData = await getRewardsPageData(user);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-maroon">Rewards</p>
          <h1 className="display mt-1.5 text-4xl text-ink">Points, lots, and nearby earn.</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            Every point is a shilling at KES 1, tracked in lots from earning to maturity or expiry.
          </p>
        </div>
        <RedeemButton available={data.rewards.spendable} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Spendable"
          value={formatNumber(data.rewards.spendable)}
          hint={`Worth ${formatKes(data.rewards.spendableValueMinor)}`}
        />
        <KpiCard
          label="Pending"
          value={formatNumber(data.rewards.pending)}
          hint={
            data.rewards.nextMaturityAt
              ? `Next ${formatNumber(data.rewards.nextMaturityPoints)} pts matures ${new Date(data.rewards.nextMaturityAt).toLocaleDateString("en-KE")}`
              : "Nothing is maturing right now"
          }
          tone="gold"
        />
        <KpiCard
          label="Expired lifetime"
          value={formatNumber(data.rewards.expiredLifetime)}
          hint="Retired visibly after 12 months"
          tone="ink"
        />
        <KpiCard
          label="Bill credit"
          value={formatKes(data.rewards.billCreditMinor)}
          hint={data.rewards.billCreditMinor > 0 ? "Applies to the next payment automatically" : "Redeem 50+ points to create credit"}
          tone="sage"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <SectionCard eyebrow="Your lots" title="Reward lot ledger">
          {data.rewards.lots.length === 0 ? (
            <p className="text-sm text-muted">No reward lots yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.rewards.lots.map((lot) => (
                <li key={lot.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">{lot.title}</p>
                    <StatusPill status={lot.state} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {lot.sourceType} · {lot.funder}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-ink-2">
                    <span className="tabular">{lot.pointsOriginal} pts original</span>
                    <span className="tabular">{lot.pointsRemaining} pts remaining</span>
                    <span className="tabular">used {lot.pointsUsed}</span>
                  </div>
                  <p className="mt-2 text-[11.5px] text-muted">
                    Earned {new Date(lot.earnedAt).toLocaleDateString("en-KE")} · matures{" "}
                    {new Date(lot.maturesAt).toLocaleDateString("en-KE")} · expires{" "}
                    {new Date(lot.expiresAt).toLocaleDateString("en-KE")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard eyebrow="Redemptions" title="Redemption history">
          {data.redemptions.length === 0 ? (
            <p className="text-sm text-muted">No redemptions yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.redemptions.map((redemption) => (
                <li key={redemption.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">
                      {redemption.points} pts → {formatKes(redemption.valueMinor)}
                    </p>
                    <StatusPill status={redemption.status} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {redemption.appliedAt ? `Applied ${new Date(redemption.appliedAt).toLocaleDateString("en-KE")}` : "Not applied yet"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <SectionCard eyebrow="Nearby merchants" title="Verified inside the 2 km ring">
          {data.merchants.length === 0 ? (
            <p className="text-sm text-muted">No merchants are listed yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.merchants.map((merchant) => (
                <li key={merchant.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">{merchant.name}</p>
                    <span className="chip chip-gold">{merchant.earnMultiplier}× points</span>
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {CATEGORY_META[merchant.category].label} · {merchant.distanceLabel} away in {merchant.area}
                  </p>
                  <p className="mt-1 text-[12.5px] text-muted">{merchant.perk}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard eyebrow="Neighborhood Pulse" title="Aggregate metrics">
          {data.metrics.length === 0 ? (
            <p className="text-sm text-muted">No aggregate metrics yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.metrics.map((metric) => (
                <li key={metric.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">{metric.value}</p>
                    <TrendingUp aria-hidden="true" className="h-4 w-4 text-gold-deep" />
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">{metric.label}</p>
                  <p className="mt-1 text-[11.5px] font-semibold text-muted">
                    {metric.householdsIncluded} households · {metric.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

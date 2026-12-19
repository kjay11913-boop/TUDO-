import Link from "next/link";
import { ArrowRight, ArrowUpRight, Gift, MapPin, ReceiptText, Wallet } from "lucide-react";
import { KpiCard, SectionCard, StatusPill } from "@/components/ui";
import type { DashboardData } from "@/lib/dto";
import { TX_KIND_LABELS } from "@/lib/constants";
import { formatKes, formatNumber } from "@/lib/money";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/data";
import { formatDayMonth } from "@/lib/dates";

const INSIGHT_TONE_CLASS: Record<string, string> = {
  maroon: "bg-maroon-soft text-maroon",
  sage: "bg-sage-soft text-sage-deep",
  gold: "bg-gold-soft text-gold-deep",
  ink: "bg-sand-2 text-ink",
};

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData(user);

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-maroon">Dashboard</p>
          <h1 className="display mt-1.5 text-4xl text-ink">
            Habari, {data.firstName}.
          </h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            Here&apos;s what is happening with {data.area}, in rent, points, and the neighborhood ring.
          </p>
        </div>
        <Link href="/app/pay" className="btn btn-primary">
          Pay something
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Spendable TudoPoints"
          value={formatNumber(data.rewards.spendable)}
          hint={`Worth ${formatKes(data.rewards.spendableValueMinor)} at KES 1 each`}
        />
        <KpiCard
          label="Pending points"
          value={formatNumber(data.rewards.pending)}
          hint={
            data.rewards.nextMaturityAt
              ? `Next ${formatNumber(data.rewards.nextMaturityPoints)} pts matures ${formatDayMonth(data.rewards.nextMaturityAt)}`
              : "Nothing is maturing right now"
          }
          tone="gold"
        />
        <KpiCard
          label="Bill credit"
          value={formatKes(data.rewards.billCreditMinor)}
          hint={data.rewards.billCreditMinor > 0 ? "Applies automatically to the next payment" : "Redeem 50+ points to create credit"}
          tone="sage"
        />
        <KpiCard
          label="Open obligations"
          value={formatNumber(data.obligations.length)}
          hint={`${formatKes(data.obligations.reduce((sum, item) => sum + item.amountDueMinor, 0))} total due`}
          tone="ink"
        />
      </div>

      {/* Insights */}
      <SectionCard eyebrow="Household radar" title="What Tudo suggests">
        <div className="grid gap-4 md:grid-cols-2">
          {data.insights.map((insight) => (
            <div key={insight.id} className="rounded-[24px] border border-sand/80 bg-cream p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow text-muted">{insight.eyebrow}</p>
                <span className={INSIGHT_TONE_CLASS[insight.tone] ?? "bg-sand-2 text-ink"}>
                  <span className="chip">{insight.tone}</span>
                </span>
              </div>
              <h3 className="display mt-2 text-xl text-ink">{insight.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{insight.body}</p>
              <Link
                href={insight.actionHref}
                className="btn btn-soft btn-sm mt-4"
              >
                {insight.actionLabel}
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Quick actions */}
      <SectionCard eyebrow="Quick actions" title="Move money or see rewards">
        <div className="flex flex-wrap gap-3">
          <Link href="/app/pay?tab=rent" className="btn btn-dark">
            Pay rent
            <ReceiptText aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link href="/app/pay?tab=utilities" className="btn btn-dark">
            Pay utilities
            <Wallet aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link href="/app/pay?tab=scan" className="btn btn-dark">
            Pay a merchant with KE-QR
            <MapPin aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link href="/app/rewards" className="btn btn-dark">
            Redeem points
            <Gift aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link href="/app/card" className="btn btn-dark">
            Tudo Card
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </SectionCard>

      {/* Properties and obligations */}
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <SectionCard eyebrow="Your home" title="Properties">
          {data.properties.length === 0 ? (
            <p className="text-sm text-muted">No properties are attached to this household yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.properties.map((property) => (
                <li key={property.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">{property.name}</p>
                    <StatusPill status={property.isPrimary ? "ACTIVE" : "INACTIVE"} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">{property.address}</p>
                  <p className="mt-2 text-[13px] font-semibold text-ink-2">
                    Monthly rent: {formatKes(property.monthlyRentMinor)}
                    <span className="font-normal text-muted"> · due day {property.dueDay}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard eyebrow="Open items" title="Obligations">
          {data.obligations.length === 0 ? (
            <p className="text-sm text-muted">Nothing is due right now.</p>
          ) : (
            <ul className="space-y-3">
              {data.obligations.map((item) => (
                <li key={item.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">{item.providerName}</p>
                    <StatusPill status={item.status} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {item.propertyName ? `${item.propertyName} · ` : ""}
                    {item.periodLabel}
                  </p>
                  <p className="mt-2 text-[13px] font-semibold text-ink-2 tabular">
                    {formatKes(item.amountDueMinor)}
                    <span className="font-normal text-muted"> · {new Date(item.dueDate).toLocaleDateString("en-KE")}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Recent activity */}
      <SectionCard eyebrow="Recent activity" title="Latest movements" actions={<Link href="/app/ledger" className="link-quiet">Open ledger</Link>}>
        {data.recentTransactions.length === 0 ? (
          <p className="text-sm text-muted">No transactions yet for this household.</p>
        ) : (
          <ul className="space-y-3">
            {data.recentTransactions.map((tx) => (
              <li key={tx.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-ink">{tx.description}</p>
                  <StatusPill status={tx.status} />
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  {TX_KIND_LABELS[tx.kind as keyof typeof TX_KIND_LABELS] ?? tx.kind} · {tx.rail} · {new Date(tx.createdAt).toLocaleString("en-KE")}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-[12.5px] font-semibold text-ink-2">
                  <span className="tabular">{formatKes(tx.totalMinor)}</span>
                  <span className="tabular">fees {formatKes(tx.feeMinor)}</span>
                  <span className="tabular">credit {formatKes(tx.creditAppliedMinor)}</span>
                  <span className="tabular">{tx.pointsDelta > 0 ? "+" : ""}{formatNumber(tx.pointsDelta)} pts</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {/* Merchants + metrics */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <SectionCard eyebrow="Neighborhood" title="Closest strong earners">
          {data.topMerchants.length === 0 ? (
            <p className="text-sm text-muted">No nearby merchants yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.topMerchants.map((merchant) => (
                <li key={merchant.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-ink">{merchant.name}</p>
                    <span className="chip chip-gold">{merchant.earnMultiplier}× points</span>
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {merchant.distanceLabel} away in {merchant.area}
                  </p>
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
                  <p className="font-extrabold text-ink">{metric.value}</p>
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

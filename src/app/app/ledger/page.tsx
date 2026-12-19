import type { Metadata } from "next";
import { BookOpenCheck, Scale } from "lucide-react";
import { KpiCard, SectionCard, StatusPill } from "@/components/ui";
import type { LedgerPageData } from "@/lib/dto";
import { formatKes, formatNumber } from "@/lib/money";
import { requireUser } from "@/lib/auth";
import { getLedgerPageData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Ledger",
  description: "Double-entry accounts, trial balance totals, and every transaction with its journal entries.",
};

export default async function LedgerPage() {
  const user = await requireUser();
  const data: LedgerPageData = await getLedgerPageData(user);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-maroon">Ledger</p>
          <h1 className="display mt-1.5 text-4xl text-ink">Double-entry, balanced, and inspectable.</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            Every payment, reward, and redemption posts a balanced journal. Here is the trial balance
            and the full transaction trail.
          </p>
        </div>
        <span className="chip chip-sage">
          <Scale aria-hidden="true" className="h-3.5 w-3.5" />
          {data.totals.balanced ? "Balanced" : "Unbalanced"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total debits"
          value={formatKes(data.totals.debitMinor)}
          hint={`${formatNumber(data.totals.entryCount)} journal entries`}
        />
        <KpiCard
          label="Total credits"
          value={formatKes(data.totals.creditMinor)}
          hint={`${formatNumber(data.totals.entryCount)} journal entries`}
        />
        <KpiCard
          label="Transactions"
          value={formatNumber(data.totals.transactionCount)}
          hint="Payments and reward movements"
        />
        <KpiCard
          label="Entries"
          value={formatNumber(data.totals.entryCount)}
          hint="Balanced debit = credit"
          tone="ink"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <SectionCard eyebrow="Chart of accounts" title="Accounts">
          <ul className="space-y-3">
            {data.accounts.map((account) => (
              <li key={account.id} className="rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-ink">{account.code}</p>
                  <span className="chip chip-neutral">{account.type}</span>
                </div>
                <p className="mt-1 text-[13px] font-semibold text-ink-2">{account.name}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{account.description}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-ink-2">
                  <span className="tabular">Dr {formatKes(account.debitMinor)}</span>
                  <span className="tabular">Cr {formatKes(account.creditMinor)}</span>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard eyebrow="Trial balance" title="Totals" actions={<BookOpenCheck aria-hidden="true" className="h-4 w-4" />}>
          <div className="rounded-[24px] border border-sand/80 bg-cream p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-muted">Debits</span>
              <span className="tabular font-extrabold text-ink">{formatKes(data.totals.debitMinor)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-muted">Credits</span>
              <span className="tabular font-extrabold text-ink">{formatKes(data.totals.creditMinor)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-muted">Net debit side</span>
              <span className="tabular font-extrabold text-ink">{formatKes(data.totals.netDebitMinor)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-muted">Net credit side</span>
              <span className="tabular font-extrabold text-ink">{formatKes(data.totals.netCreditMinor)}</span>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard eyebrow="Transactions" title="Every transaction with its entries">
        {data.transactions.length === 0 ? (
          <p className="text-sm text-muted">No transactions yet.</p>
        ) : (
          <ul className="space-y-4">
            {data.transactions.map((transaction) => (
              <li key={transaction.id} className="rounded-[24px] border border-sand/80 bg-cream p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-ink">{transaction.description}</p>
                  <StatusPill status={transaction.status} />
                </div>
                <p className="mt-1 text-[12.5px] text-muted">
                  {transaction.reference} · {transaction.rail}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-ink-2">
                  <span className="tabular">Total {formatKes(transaction.totalMinor)}</span>
                  <span className="tabular">Fees {formatKes(transaction.feeMinor)}</span>
                  <span className="tabular">Credit {formatKes(transaction.creditAppliedMinor)}</span>
                  <span className="tabular">{transaction.pointsDelta > 0 ? `+${transaction.pointsDelta} pts` : `${transaction.pointsDelta} pts`}</span>
                </div>

                {transaction.entries.length > 0 ? (
                  <div className="mt-4 space-y-2 rounded-[20px] border border-sand/70 bg-cream/70 p-4">
                    {transaction.entries.map((entry) => (
                      <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                        <span className="font-extrabold text-ink">{entry.accountCode}</span>
                        <span className="chip chip-neutral">{entry.direction}</span>
                        <span className="tabular font-semibold text-ink-2">{formatKes(entry.amountMinor)}</span>
                        {entry.memo ? <span className="text-muted">{entry.memo}</span> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}

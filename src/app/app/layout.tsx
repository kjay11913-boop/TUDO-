import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Gift, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { MobileBottomNav, SidebarNav } from "@/components/AppNav";
import { Logo } from "@/components/Logo";
import { SignOutButton } from "@/components/SignOutButton";
import { requireUser } from "@/lib/auth";
import { getRewardTotalsForUser } from "@/lib/data";
import { formatKes, formatNumber } from "@/lib/money";
import { initials } from "@/lib/phone";

export const metadata: Metadata = {
  title: {
    default: "Dashboard",
    template: "%s · Tudo",
  },
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const rewards = await getRewardTotalsForUser(user);
  const hasPending = rewards.pending > 0;
  const area = user.household?.area ?? "Kilimani";

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[266px_1fr]">
      {/* Desktop sidebar */}
      <aside className="relative hidden h-screen flex-col overflow-hidden bg-night p-5 text-cream lg:sticky lg:top-0 lg:flex xl:p-6">
        <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-maroon/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.09] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />

        <div className="relative flex items-center justify-between">
          <Logo href="/app" tone="cream" />
          <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-cream/45">
            Demo
          </span>
        </div>

        <div className="relative mt-8">
          <SidebarNav hasPending={hasPending} />
        </div>

        {/* Points card */}
        <div className="relative mt-7 rounded-[24px] border border-white/10 bg-[linear-gradient(150deg,rgba(255,255,255,0.09),rgba(255,255,255,0.035))] p-4.5 shadow-[0_24px_50px_-30px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-cream/45">
              <Gift aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
              TudoPoints
            </span>
            <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[9.5px] font-extrabold text-gold">
              KES 1 = 1 pt
            </span>
          </div>
          <p className="mt-3.5 flex items-baseline gap-1.5">
            <span className="tabular font-display text-[2.35rem] font-semibold leading-none tracking-[-0.03em] text-cream">
              {formatNumber(rewards.spendable)}
            </span>
            <span className="text-[12px] font-bold text-cream/50">spendable</span>
          </p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-cream/55">
            Worth {formatKes(rewards.spendableValueMinor)} in bill credit
            {rewards.pending > 0 ? ` · ${formatNumber(rewards.pending)} pts maturing` : ""}.
          </p>
          {rewards.billCreditMinor > 0 && (
            <p className="mt-2 rounded-xl bg-sage/20 px-2.5 py-1.5 text-[11px] font-bold text-[#BFE3CB]">
              {formatKes(rewards.billCreditMinor)} bill credit ready to apply
            </p>
          )}
          <Link
            href="/app/rewards"
            className="mt-3.5 inline-flex items-center gap-1.5 text-[12px] font-extrabold text-gold transition hover:gap-2.5"
          >
            Open rewards
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* User block */}
        <div className="relative mt-auto pt-6">
          <div className="flex items-center gap-2.5 rounded-[22px] border border-white/10 bg-white/[0.04] p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-cream font-display text-[15px] font-semibold text-maroon">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold text-cream">{user.name}</p>
              <p className="flex items-center gap-1 truncate text-[10.5px] font-semibold text-cream/45">
                <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-gold" />
                {area}, Nairobi
              </p>
            </div>
            <SignOutButton variant="sidebar" label="" />
          </div>
          <p className="mt-3.5 flex items-start gap-1.5 px-1 text-[10px] leading-relaxed text-cream/35">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
            Double-entry ledger · demo funds only. No real money moves.
          </p>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen min-w-0 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex h-[64px] items-center justify-between gap-3 border-b border-sand/70 bg-paper/90 px-4 backdrop-blur-xl sm:px-6 lg:hidden">
          <Logo href="/app" />
          <div className="flex items-center gap-2">
            <Link
              href="/app/rewards"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-3 py-2 text-[12px] font-extrabold text-ink shadow-sm"
              aria-label={`${rewards.spendable} spendable TudoPoints`}
            >
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
              <span className="tabular">{formatNumber(rewards.spendable)}</span>
              <span className="font-semibold text-muted">pts</span>
              {rewards.pending > 0 && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
            </Link>
            <SignOutButton variant="topbar" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-14 lg:pt-8 xl:px-10">
          {children}
        </main>
      </div>

      <MobileBottomNav hasPending={hasPending} />
    </div>
  );
}

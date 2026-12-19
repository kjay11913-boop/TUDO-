import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpenCheck,
  Building2,
  Check,
  Coffee,
  CreditCard,
  Dumbbell,
  House,
  Landmark,
  MapPin,
  Nfc,
  Pill,
  Scale,
  Scissors,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { LandingCardShowcase } from "@/components/LandingCardShowcase";
import { Logo } from "@/components/Logo";
import { WaitlistForm } from "@/components/WaitlistForm";
import { getSessionUser } from "@/lib/auth";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: { absolute: "Tudo — Rent, rewards and your neighborhood in one place" },
  description:
    "Tudo is Nairobi's neighborhood money app: fee-free rent rails, a matte maroon card with transparent fees, KES 1-pegged TudoPoints, and rewards within 2 km of home.",
};

const NAV_LINKS = [
  { href: "#why", label: "Why Tudo" },
  { href: "#how", label: "Fees" },
  { href: "#points", label: "TudoPoints" },
  { href: "#neighborhood", label: "Neighborhood" },
  { href: "#waitlist", label: "Early access" },
];

const STATS = [
  { value: "0%", label: "Tudo fees on residential rent", detail: "Via M-Pesa or bank transfer" },
  { value: "KES 1", label: "Value of 1 TudoPoint", detail: "Pegged 1:1 — not a volatile token" },
  { value: "2 km", label: "Neighborhood rewards ring", detail: "Verified merchants around home" },
  { value: "48h", label: "Longest points maturity", detail: "24h for rent · 48h for KE-QR" },
];

const AUDIENCES = [
  {
    icon: Users,
    kicker: "For tenants",
    title: "Rent without the runaround.",
    copy: "One calm place for rent, bills, your card and the rewards you actually use on a normal Nairobi week.",
    points: [
      "0% Tudo fee on rent via M-Pesa or bank",
      "0.5% back in TudoPoints every rent cycle",
      "Bills, card controls and nearby rewards in one app",
    ],
    linkLabel: "Join as a tenant",
    tile: "bg-maroon-soft text-maroon",
    bar: "bg-maroon",
    link: "text-maroon",
  },
  {
    icon: Building2,
    kicker: "For landlords",
    title: "Predictable rent. Visible ledger.",
    copy: "Give tenants a fee-free way to pay and get a clean, reconcilable record of every cycle without chasing screenshots.",
    points: [
      "Receipted rent payments with a ledger reference",
      "No cash handling or spreadsheet reconciliation",
      "Neighborhood density that keeps good tenants close",
    ],
    linkLabel: "Join as a landlord",
    tile: "bg-sage-soft text-sage-deep",
    bar: "bg-sage",
    link: "text-sage-deep",
  },
  {
    icon: Store,
    kicker: "For merchants",
    title: "A rewards program with zero hardware.",
    copy: "Your existing till becomes a loyalty programme. Regulars earn points worth a shilling each — and keep coming back inside the ring.",
    points: [
      "Turn an M-Pesa till into a KE-QR rewards till",
      "Merchant-funded points, no member fee at checkout",
      "2.5% network fee only when you get paid",
    ],
    linkLabel: "Join as a merchant",
    tile: "bg-gold-soft text-gold-deep",
    bar: "bg-gold",
    link: "text-gold-deep",
  },
];

const FEE_ROWS = [
  {
    title: "Residential rent",
    rail: "M-Pesa or bank transfer",
    fee: "0%",
    badge: "Fee-free",
    badgeClass: "chip-sage",
    detail: "Earn 0.5% back in TudoPoints, Tudo-funded, once the payment completes.",
  },
  {
    title: "Utility bills",
    rail: "M-Pesa or bank transfer",
    fee: "0%",
    badge: "Fee-free",
    badgeClass: "chip-sage",
    detail: "No points on bills — just a clean, tracked payment with a receipt.",
  },
  {
    title: "Rent or bills on Tudo Card",
    rail: "External payment method",
    fee: "1.5%",
    badge: "Shown upfront",
    badgeClass: "chip-gold",
    detail: "Cost-recovery fee, disclosed before you confirm. Use the fee-free rail to keep more.",
  },
  {
    title: "Pay a nearby merchant",
    rail: "KE-QR or M-Pesa at the till",
    fee: "KES 0",
    badge: "Member fee-free",
    badgeClass: "chip-sage",
    detail: "You pay the sticker price. The merchant funds 1% × multiplier points and a 2.5% network fee from settlement.",
  },
];

const POINT_STEPS = [
  {
    step: "01",
    title: "Earn on rent",
    body: "0.5% of residential rent comes back as TudoPoints, funded by Tudo. A KES 52,000 cycle earns 260 pts.",
  },
  {
    step: "02",
    title: "Earn nearby",
    body: "1% × merchant multiplier on KE-QR spends: 3× at cafés and dining, 2× at pharmacies, salons, fitness and home services, 1.5× at groceries.",
  },
  {
    step: "03",
    title: "Mature, then spend",
    body: "Rent points clear in 24 hours, merchant points in 48. Redeem from 50 pts into bill credit and it lands on your next payment automatically.",
  },
  {
    step: "04",
    title: "Know the expiry",
    body: "Every lot lives for 12 months and retires visibly. Points stay pegged at KES 1 each, with no games.",
  },
];

const MAP_PINS = [
  { label: "Kahawa Corner", multiplier: "3×", left: "22%", top: "25%", dot: "bg-gold" },
  { label: "Arboretum Roastery", multiplier: "3×", left: "63%", top: "12%", dot: "bg-gold" },
  { label: "Jirani Fresh", multiplier: "1.5×", left: "25%", top: "68%", dot: "bg-sage" },
  { label: "Uzima Pharmacy", multiplier: "2×", left: "74%", top: "37%", dot: "bg-[#6FB3C4]" },
  { label: "Suzie Beauty Bar", multiplier: "2×", left: "53%", top: "85%", dot: "bg-[#D58FB0]" },
  { label: "Pulse Fitness", multiplier: "2×", left: "80%", top: "72%", dot: "bg-[#E08871]" },
];

const CATEGORY_CHIPS = [
  { icon: Coffee, label: "Cafés & dining" },
  { icon: ShoppingBasket, label: "Groceries" },
  { icon: Pill, label: "Pharmacies" },
  { icon: Scissors, label: "Salons" },
  { icon: Dumbbell, label: "Fitness" },
  { icon: House, label: "Home services" },
];

export default async function LandingPage() {
  const user = await getSessionUser();
  const signedIn = Boolean(user);
  const appHref = signedIn ? "/app" : "/login";

  return (
    <div className="min-h-screen overflow-x-hidden bg-paper">
      {/* ------------------------------------------------------------------ */}
      {/* Header                                                             */}
      {/* ------------------------------------------------------------------ */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-sand/70 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo />
          <nav aria-label="Landing sections" className="hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-3.5 py-2 text-[13px] font-bold text-ink-2 transition hover:bg-ink/5 hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {signedIn ? (
              <Link href="/app" className="btn btn-primary btn-sm">
                Open your app
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                  Sign in
                </Link>
                <Link href="#waitlist" className="btn btn-primary btn-sm">
                  Get started
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* ---------------------------------------------------------------- */}
        {/* Hero                                                             */}
        {/* ---------------------------------------------------------------- */}
        <section className="paper-grain relative pb-14 pt-28 sm:pt-32 lg:pb-20 lg:pt-36">
          <div className="pointer-events-none absolute -left-32 top-32 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-maroon/10 blur-3xl" />
          <div className="section-pad relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.03fr_0.97fr] lg:gap-8">
            <div className="stagger">
              <span className="chip border border-maroon/10 bg-cream/85 text-maroon shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
                </span>
                Nairobi · Kilimani &amp; Westlands
              </span>

              <h1 className="display mt-6 max-w-[13ch] text-balance text-[2.85rem] leading-[0.98] text-ink sm:text-6xl lg:text-[4.45rem] xl:text-[5rem]">
                Your household, running{" "}
                <span className="display-italic relative inline-block text-maroon">
                  smarter.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 220 14"
                    className="absolute -bottom-2 left-0 h-3 w-full text-gold/70"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M3 9 C48 2 100 2 128 7 S190 11 217 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-pretty text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">
                Tudo makes rent feel lighter: fee-free rails for Nairobi tenants, a matte-maroon card
                with no surprise fees, and TudoPoints worth{" "}
                <strong className="font-extrabold text-ink">KES 1 each</strong> at the cafés, groceries
                and pharmacies within 2 km of home.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href="#waitlist" className="btn btn-primary btn-lg">
                  Get started free
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link href={appHref} className="btn btn-secondary btn-lg">
                  {signedIn ? "Open the dashboard" : "Explore the live demo"}
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-[12.5px] font-bold text-ink-2">
                <li className="flex items-center gap-1.5">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-soft text-sage-deep">
                    <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                  </span>
                  No real money moves
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-soft text-sage-deep">
                    <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                  </span>
                  Demo OTP: 123456
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-soft text-sage-deep">
                    <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                  </span>
                  Installs as an app
                </li>
              </ul>
            </div>

            <div className="relative">
              <LandingCardShowcase />
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Stats strip                                                      */}
        {/* ---------------------------------------------------------------- */}
        <section aria-label="Tudo at a glance" className="section-pad relative mx-auto max-w-7xl pb-16 sm:pb-20">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-sand bg-sand/80 shadow-soft sm:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="bg-cream p-5 sm:p-6">
                <p className="display text-[2rem] leading-none text-maroon sm:text-[2.4rem]">{stat.value}</p>
                <p className="mt-3 text-[13px] font-extrabold leading-snug text-ink">{stat.label}</p>
                <p className="mt-1 text-[11.5px] leading-snug text-muted">{stat.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Why Tudo                                                         */}
        {/* ---------------------------------------------------------------- */}
        <section id="why" className="scroll-mt-24 border-y border-sand/70 bg-cream py-20 sm:py-28">
          <div className="section-pad mx-auto max-w-7xl">
            <div className="grid items-end gap-6 lg:grid-cols-[1fr_0.72fr]">
              <div>
                <p className="eyebrow text-maroon">Built for the whole block</p>
                <h2 className="display mt-3 max-w-[18ch] text-balance text-4xl text-ink sm:text-5xl lg:text-[3.65rem]">
                  One app. Three people it makes life easier.
                </h2>
              </div>
              <p className="text-pretty text-[15px] leading-relaxed text-muted lg:pb-1.5">
                Tudo works because everyone in the neighborhood wins. Tenants get breathing room,
                landlords get clean settlements, and nearby merchants get loyal regulars without buying
                a single piece of hardware.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {AUDIENCES.map((audience) => {
                const Icon = audience.icon;
                return (
                  <article
                    key={audience.kicker}
                    className="group relative flex flex-col overflow-hidden rounded-[28px] border border-sand bg-white/85 p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7"
                  >
                    <span className={cn("absolute inset-x-0 top-0 h-1", audience.bar)} />
                    <div className="flex items-center justify-between gap-3">
                      <span className={cn("icon-tile", audience.tile)}>
                        <Icon aria-hidden="true" className="h-[22px] w-[22px]" />
                      </span>
                      <span className="chip chip-neutral">{audience.kicker}</span>
                    </div>
                    <h3 className="display mt-6 text-[1.8rem] leading-[1.08] text-ink">{audience.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{audience.copy}</p>
                    <ul className="mt-6 space-y-3 text-[13px] font-semibold leading-snug text-ink-2">
                      {audience.points.map((point) => (
                        <li key={point} className="flex items-start gap-2.5">
                          <span className={cn("mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full", audience.tile)}>
                            <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href="#waitlist"
                      className={cn(
                        "mt-7 inline-flex items-center gap-1.5 self-start text-[13px] font-extrabold transition group-hover:gap-2.5",
                        audience.link,
                      )}
                    >
                      {audience.linkLabel}
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Fees / how money moves                                           */}
        {/* ---------------------------------------------------------------- */}
        <section id="how" className="relative scroll-mt-24 overflow-hidden py-20 sm:py-28">
          <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
          <div className="section-pad relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
            <div>
              <p className="eyebrow text-maroon">Transparent by design</p>
              <h2 className="display mt-3 max-w-[13ch] text-balance text-4xl text-ink sm:text-5xl lg:text-[3.65rem]">
                Matte maroon outside. Crystal clear inside.
              </h2>
              <p className="mt-5 max-w-lg text-pretty text-[15px] leading-relaxed text-ink-2">
                Most money apps make you find the fee after you tap confirm. Tudo puts the quote on the
                table first — for members and merchants — and keeps the accounting honest underneath.
              </p>

              <ul className="mt-8 space-y-5">
                <li className="flex items-start gap-3.5">
                  <span className="icon-tile bg-maroon-soft text-maroon">
                    <Scale aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-ink">Two sides of the fee sheet, always shown</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">
                      You see what you pay before you confirm. Merchants see exactly what funds your points.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="icon-tile bg-sage-soft text-sage-deep">
                    <Landmark aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-ink">Fee-free residential rails by default</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">
                      M-Pesa and bank transfers carry a 0% Tudo fee. The Tudo Card is the external option,
                      priced openly at 1.5%.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="icon-tile bg-gold-soft text-gold-deep">
                    <BookOpenCheck aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-ink">A real double-entry ledger underneath</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">
                      Every payment, point and bill credit posts a balanced journal. The demo lets you inspect
                      the trial balance yourself.
                    </p>
                  </div>
                </li>
              </ul>

              <Link href={appHref} className="btn btn-dark mt-8">
                See the fee sheet inside the demo
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>

            <div className="card overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/80 px-6 py-5 sm:px-7">
                <div>
                  <p className="eyebrow text-muted">The fee sheet</p>
                  <h3 className="display mt-1 text-[1.7rem] text-ink">What you pay. What they pay.</h3>
                </div>
                <span className="chip chip-sage">
                  <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                  No hidden spreads
                </span>
              </div>
              <div className="divide-y divide-sand/70">
                {FEE_ROWS.map((row, index) => (
                  <div
                    key={row.title}
                    className={cn(
                      "grid gap-3 px-6 py-5 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-6 sm:px-7",
                      index === 0 && "bg-sage-soft/35",
                    )}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14.5px] font-extrabold text-ink">{row.title}</p>
                        <span className={cn("chip", row.badgeClass)}>{row.badge}</span>
                      </div>
                      <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{row.rail}</p>
                      <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink-2">{row.detail}</p>
                    </div>
                    <p className="display text-[2rem] leading-none text-maroon sm:text-right sm:text-[2.3rem]">{row.fee}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-start gap-2.5 bg-sand-2/60 px-6 py-4 text-[11.5px] leading-relaxed text-muted sm:px-7">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
                Illustrative demo fee sheet. No real funds move in this MVP. The Tudo Card is a mock
                product and is not issued by a bank yet.
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* TudoPoints + ledger                                              */}
        {/* ---------------------------------------------------------------- */}
        <section id="points" className="scroll-mt-24 border-y border-sand/70 bg-cream py-20 sm:py-28">
          <div className="section-pad mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div>
              <p className="eyebrow text-maroon">TudoPoints, not mystery coins</p>
              <h2 className="display mt-3 max-w-[13ch] text-balance text-4xl text-ink sm:text-5xl lg:text-[3.65rem]">
                A point is a shilling. Literally.
              </h2>
              <p className="mt-5 max-w-lg text-pretty text-[15px] leading-relaxed text-ink-2">
                No floating token, no conversion maze. One TudoPoint is always worth KES 1 in bill
                credit, and every point is tracked in its own lot from the moment it is earned to the
                day it matures, gets spent, or retires.
              </p>

              <ol className="mt-8 space-y-5">
                {POINT_STEPS.map((item) => (
                  <li key={item.step} className="flex gap-4">
                    <span className="display mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-maroon text-[15px] font-semibold text-cream">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-ink">{item.title}</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="card p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow text-muted">Points lifecycle</p>
                  <h3 className="display mt-1 text-[1.75rem] text-ink">Your points, in plain sight.</h3>
                </div>
                <span className="chip chip-neutral">See live lots in the demo</span>
              </div>

              <div className="mt-6 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:gap-2">
                <div className="rounded-2xl border border-gold/25 bg-gold-soft/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow text-gold-deep">Pending</span>
                    <Zap aria-hidden="true" className="h-4 w-4 text-gold-deep" />
                  </div>
                  <p className="tabular mt-3 text-[1.6rem] font-extrabold leading-none text-ink">84 pts</p>
                  <p className="mt-2 text-[11.5px] font-semibold leading-snug text-gold-deep/90">
                    Kahawa Corner · clears in 48h
                  </p>
                </div>
                <ArrowRight aria-hidden="true" className="mx-auto hidden h-4 w-4 text-muted sm:block" />
                <ArrowRight aria-hidden="true" className="mx-auto h-4 w-4 rotate-90 text-muted sm:hidden" />
                <div className="rounded-2xl border border-sage/25 bg-sage-soft/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow text-sage-deep">Spendable</span>
                    <Wallet aria-hidden="true" className="h-4 w-4 text-sage-deep" />
                  </div>
                  <p className="tabular mt-3 text-[1.6rem] font-extrabold leading-none text-ink">1,322 pts</p>
                  <p className="mt-2 text-[11.5px] font-semibold leading-snug text-sage-deep/90">
                    Worth KES 1,322 as bill credit
                  </p>
                </div>
                <ArrowRight aria-hidden="true" className="mx-auto hidden h-4 w-4 text-muted sm:block" />
                <ArrowRight aria-hidden="true" className="mx-auto h-4 w-4 rotate-90 text-muted sm:hidden" />
                <div className="rounded-2xl border border-sand bg-sand-2/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow text-muted">Expired</span>
                    <TrendingUp aria-hidden="true" className="h-4 w-4 rotate-180 text-muted" />
                  </div>
                  <p className="tabular mt-3 text-[1.6rem] font-extrabold leading-none text-ink">75 pts</p>
                  <p className="mt-2 text-[11.5px] font-semibold leading-snug text-muted">
                    Retired visibly after 12 months
                  </p>
                </div>
              </div>

              <div className="relative mt-5 overflow-hidden rounded-2xl bg-night p-5 text-cream">
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold/15 blur-2xl" />
                <div className="relative flex items-center justify-between gap-3">
                  <span className="eyebrow text-gold">Double-entry ledger</span>
                  <span className="chip border border-sage/40 bg-sage/20 text-[#BFE3CB]">
                    <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    Balanced to the cent
                  </span>
                </div>
                <div className="relative mt-4 space-y-3 font-mono text-[11.5px] leading-relaxed sm:text-xs">
                  <div>
                    <p className="font-sans text-[12px] font-bold text-cream">Rent payment · KES 52,000 · M-Pesa</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-cream/65">
                      <span className="tabular">Dr Cash &amp; clearing 52,000</span>
                      <span className="tabular">Cr Landlord payable 52,000</span>
                    </div>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div>
                    <p className="font-sans text-[12px] font-bold text-cream">Points earned · 260 TudoPoints</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-cream/65">
                      <span className="tabular">Dr Reward expense 260</span>
                      <span className="tabular">Cr TudoPoints liability 260</span>
                    </div>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div>
                    <p className="font-sans text-[12px] font-bold text-cream">Redeem 500 pts → bill credit</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-cream/65">
                      <span className="tabular">Dr TudoPoints liability 500</span>
                      <span className="tabular">Cr Bill credits liability 500</span>
                    </div>
                  </div>
                </div>
                <p className="relative mt-4 text-[11px] leading-relaxed text-cream/50">
                  Real journal entries from the seeded household. Open the in-app ledger to inspect all
                  30+ transactions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Neighborhood 2km moat                                            */}
        {/* ---------------------------------------------------------------- */}
        <section id="neighborhood" className="relative scroll-mt-24 overflow-hidden bg-night py-20 text-cream sm:py-28">
          <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-maroon/40 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.12] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />

          <div className="section-pad relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1fr_0.96fr] lg:gap-12">
            <div>
              <p className="eyebrow text-gold">The 2 km density moat</p>
              <h2 className="display mt-3 max-w-[12ch] text-balance text-4xl text-cream sm:text-5xl lg:text-[3.7rem]">
                Rewards should feel{" "}
                <span className="display-italic text-gold">local.</span>
              </h2>
              <p className="mt-5 max-w-lg text-pretty text-[15px] leading-relaxed text-cream/70">
                Tudo is built block by block, not city by city. When enough households inside a 2 km ring
                join, nearby merchants can fund meaningful points — and the network gets more valuable
                for everyone inside it.
              </p>

              <dl className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream/45">Cafés &amp; dining</dt>
                  <dd className="display mt-1.5 text-[2rem] leading-none text-gold">3×</dd>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-cream/55">Up to 3% back on a normal coffee run</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream/45">Daily essentials</dt>
                  <dd className="display mt-1.5 text-[2rem] leading-none text-gold">2×</dd>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-cream/55">Pharmacy, salon, fitness &amp; home services</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream/45">Groceries</dt>
                  <dd className="display mt-1.5 text-[2rem] leading-none text-gold">1.5×</dd>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-cream/55">1.5% back on the weekly shop</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream/45">Private by default</dt>
                  <dd className="display mt-1.5 text-[2rem] leading-none text-gold">20+</dd>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-cream/55">Households minimum before Pulse aggregates appear</p>
                </div>
              </dl>

              <div className="mt-7 flex flex-wrap gap-2">
                {CATEGORY_CHIPS.map((category) => {
                  const Icon = category.icon;
                  return (
                    <span
                      key={category.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11.5px] font-bold text-cream/80"
                    >
                      <Icon aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
                      {category.label}
                    </span>
                  );
                })}
              </div>

              <p className="mt-6 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-[12px] leading-relaxed text-cream/65">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#BFE3CB]" />
                <span>
                  <strong className="font-bold text-cream">Privacy-safe neighborhood Pulse.</strong> Aggregate
                  figures only appear when 20 or more households are included. Nobody sees your individual
                  spend, points or address.
                </span>
              </p>
            </div>

            {/* Neighborhood map illustration */}
            <div className="relative mx-auto aspect-square w-full max-w-[520px]">
              <div className="absolute inset-[3%] rounded-full border border-dashed border-cream/20" />
              <div className="absolute inset-[16%] rounded-full border border-cream/10" />
              <div className="absolute inset-[30%] rounded-full border border-cream/10" />
              <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(197,138,74,0.2),rgba(90,26,38,0.14)_52%,transparent_72%)]" />
              <div className="absolute inset-x-[3%] top-1/2 h-px bg-cream/10" />
              <div className="absolute inset-y-[3%] left-1/2 w-px bg-cream/10" />
              <div className="dot-grid absolute inset-[11%] rounded-full opacity-30 [mask-image:radial-gradient(circle,black_30%,transparent_70%)]" />

              <span className="absolute right-[6%] top-[15%] text-[9px] font-extrabold uppercase tracking-[0.2em] text-cream/40">
                2 km ring
              </span>

              {/* Home marker */}
              <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                <div className="relative flex flex-col items-center">
                  <span className="absolute left-1/2 top-7 h-20 w-20 -translate-x-1/2 -translate-y-1/2 animate-pulse-soft rounded-full border border-gold/50" />
                  <span className="absolute left-1/2 top-7 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/20" />
                  <span className="relative grid h-14 w-14 place-items-center rounded-[19px] bg-maroon text-cream shadow-[0_20px_40px_-14px_rgba(0,0,0,0.8)] ring-4 ring-night">
                    <span className="font-display -mt-0.5 text-[34px] font-semibold leading-none">t</span>
                    <span className="absolute bottom-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-gold" />
                  </span>
                  <span className="relative mt-4 whitespace-nowrap rounded-full border border-white/10 bg-night/85 px-3 py-1.5 text-[10.5px] font-extrabold text-cream shadow-lg backdrop-blur">
                    <MapPin aria-hidden="true" className="mr-1 inline h-3 w-3 text-gold" />
                    Your home · Kilimani
                  </span>
                </div>
              </div>

              {/* Merchant pins */}
              {MAP_PINS.map((pin) => (
                <div
                  key={pin.label}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: pin.left, top: pin.top }}
                >
                  <div className="glass-dark flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-bold text-cream sm:text-[11px]">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", pin.dot)} />
                    <span className="whitespace-nowrap">{pin.label}</span>
                    <span className="rounded-full bg-gold/20 px-1.5 py-0.5 text-[9px] font-extrabold text-gold">
                      {pin.multiplier}
                    </span>
                  </div>
                </div>
              ))}

              <p className="absolute inset-x-0 bottom-[1%] text-center text-[10px] font-semibold text-cream/40">
                Illustrative map · every demo merchant sits inside the 2 km ring
              </p>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Waitlist                                                         */}
        {/* ---------------------------------------------------------------- */}
        <section id="waitlist" className="paper-grain scroll-mt-24 py-20 sm:py-28">
          <div className="section-pad mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.94fr_1.06fr] lg:gap-10">
            <div className="relative flex flex-col overflow-hidden rounded-[32px] bg-[linear-gradient(145deg,#5f1c29_0%,#5a1a26_42%,#3a0e18_100%)] p-7 text-cream shadow-lift sm:p-10">
              <svg
                aria-hidden="true"
                viewBox="0 0 500 500"
                className="pointer-events-none absolute -right-16 -top-16 h-[380px] w-[380px] opacity-[0.16]"
              >
                <g fill="none" stroke="#f6ddc6" strokeWidth="1.1">
                  <circle cx="250" cy="250" r="220" />
                  <circle cx="250" cy="250" r="165" strokeDasharray="4 7" />
                  <circle cx="250" cy="250" r="105" />
                  <path d="M10 310 C110 230 190 290 270 210 S400 130 500 180" />
                  <path d="M90 500 C130 370 220 350 290 270 S380 140 420 10" />
                  <path d="M0 150 C120 170 170 120 250 160 S380 240 500 200" />
                  <path d="M200 0 C210 90 260 140 250 230 S210 370 240 500" />
                </g>
              </svg>
              <div className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />

              <div className="relative">
                <span className="chip border border-white/15 bg-white/10 text-gold">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                  Early access
                </span>
                <h2 className="display mt-6 max-w-[11ch] text-balance text-4xl leading-[1.02] text-cream sm:text-5xl lg:text-[3.7rem]">
                  Be first on your{" "}
                  <span className="display-italic text-gold">block.</span>
                </h2>
                <p className="mt-5 max-w-md text-pretty text-[15px] leading-relaxed text-cream/72">
                  Tudo opens neighborhood by neighborhood, starting in Kilimani. Join the waitlist and
                  tell us whether you&apos;re renting, renting out, or running a shop nearby.
                </p>

                <ul className="mt-7 space-y-3.5 text-[13px] font-semibold text-cream/90">
                  {[
                    "Tenants: fee-free rent and points from your first cycle.",
                    "Landlords: reconciled rent cycles without chasing screenshots.",
                    "Merchants: zero-hardware loyalty for the regulars you already have.",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold/20 text-gold">
                        <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative mt-auto pt-9">
                <div className="rounded-2xl border border-white/12 bg-black/15 p-5 backdrop-blur-sm">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream/10 text-gold">
                      <Smartphone aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-cream">Want to look inside first?</p>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-cream/65">
                        Sign in to the seeded Kilimani household as Amina. No signup, no real money.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] font-bold text-cream/85">
                    <span className="rounded-lg bg-black/25 px-2.5 py-1.5">Phone 0712 345 678</span>
                    <span className="rounded-lg bg-black/25 px-2.5 py-1.5">OTP 123456</span>
                  </div>
                  <Link
                    href={appHref}
                    className="btn mt-4 w-full bg-cream text-maroon hover:bg-white sm:w-auto"
                  >
                    {signedIn ? "Open your dashboard" : "Open the demo app"}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            <WaitlistForm />
          </div>
        </section>
      </main>

      {/* ------------------------------------------------------------------ */}
      {/* Footer                                                             */}
      {/* ------------------------------------------------------------------ */}
      <footer className="border-t border-sand/80 bg-cream">
        <div className="section-pad mx-auto max-w-7xl py-12">
          <div className="grid gap-9 md:grid-cols-[1.3fr_0.75fr_0.75fr_0.9fr]">
            <div>
              <Logo />
              <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
                Neighborhood money for Nairobi households. Rent lighter, spend local, earn points that
                are worth exactly what they say.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip chip-neutral">
                  <CreditCard aria-hidden="true" className="h-3.5 w-3.5" />
                  TudoPoints = KES 1
                </span>
                <span className="chip chip-neutral">
                  <Nfc aria-hidden="true" className="h-3.5 w-3.5" />
                  KE-QR ready
                </span>
              </div>
            </div>
            <div>
              <p className="eyebrow text-muted">Explore</p>
              <ul className="mt-4 space-y-2.5 text-[13px] font-bold text-ink-2">
                {NAV_LINKS.slice(0, 4).map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="transition hover:text-maroon">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="eyebrow text-muted">Demo app</p>
              <ul className="mt-4 space-y-2.5 text-[13px] font-bold text-ink-2">
                <li>
                  <Link href={appHref} className="transition hover:text-maroon">
                    {signedIn ? "Dashboard" : "Sign in"}
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="transition hover:text-maroon">
                    OTP sign-in
                  </Link>
                </li>
                <li>
                  <a href="#waitlist" className="transition hover:text-maroon">
                    Join waitlist
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="eyebrow text-muted">Good to know</p>
              <ul className="mt-4 space-y-2.5 text-[12.5px] leading-relaxed text-muted">
                <li>Merchants, balances and card details are fictional.</li>
                <li>OTP codes are mocked locally. No SMS, M-Pesa or AI calls happen.</li>
                <li>PWA install works in production builds.</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-3 border-t border-sand/80 pt-6 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Tudo MVP. Built for Nairobi. No real money moves.</p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-sage" />
              Double-entry ledger · privacy-safe 20+ household aggregates
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

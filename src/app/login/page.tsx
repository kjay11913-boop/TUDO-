import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/Logo";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the seeded Tudo demo household with a mocked OTP code.",
};

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/app");

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.02fr_0.98fr]">
      {/* Story panel (desktop) */}
      <aside className="relative hidden min-h-screen overflow-hidden bg-[linear-gradient(152deg,#5f1c29_0%,#49131f_48%,#1d0c11_100%)] p-10 text-cream lg:flex lg:flex-col xl:p-14">
        <svg
          aria-hidden="true"
          viewBox="0 0 760 900"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.15]"
        >
          <g fill="none" stroke="#f6ddc6" strokeWidth="1.2">
            <path d="M-40 700 C120 590 220 430 380 360 S610 320 820 130" />
            <path d="M-30 260 C150 330 250 520 420 580 S650 540 820 650" />
            <path d="M230 -30 C260 150 330 280 320 470 S260 700 250 940" />
            <path d="M560 -30 C520 160 590 300 570 470 S510 700 530 940" />
            <path d="M40 90 C190 140 300 100 420 160 S650 250 790 180" />
            <path d="M-40 460 C110 490 200 430 310 470 S530 640 660 560 S750 430 820 450" />
            <circle cx="610" cy="210" r="120" />
            <circle cx="610" cy="210" r="76" strokeDasharray="4 8" />
            <rect x="390" y="250" width="82" height="52" rx="10" transform="rotate(14 431 276)" />
            <rect x="130" y="560" width="96" height="60" rx="10" transform="rotate(-18 178 590)" />
          </g>
        </svg>
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-gold/20 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <Logo href="/" tone="cream" />
          <span className="chip border border-white/15 bg-white/10 text-cream/75">MVP demo</span>
        </div>

        <div className="relative my-auto max-w-[540px] py-10">
          <span className="chip border border-white/15 bg-white/10 text-gold">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            Seeded Kilimani household
          </span>
          <h2 className="display mt-6 text-balance text-[3.1rem] leading-[0.98] text-cream xl:text-[3.9rem]">
            Everything is ready.{" "}
            <span className="display-italic text-gold">Just sign in.</span>
          </h2>
          <p className="mt-5 max-w-md text-pretty text-[15px] leading-relaxed text-cream/70">
            Step into a live household snapshot: fee-free rent rails, points that mature, a card you can
            freeze and reveal, neighborhood rewards inside 2 km, and a double-entry ledger you can audit.
          </p>

          <ul className="mt-8 space-y-3 text-[13px] font-semibold text-cream/85">
            {[
              "1,322 spendable TudoPoints + 234 maturing",
              "10 verified merchants inside the 2 km ring",
              "Real balanced journals behind every action",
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

        <div className="relative rounded-[24px] border border-white/12 bg-white/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-cream font-display text-lg font-semibold text-maroon">
                AW
              </span>
              <div>
                <p className="text-sm font-extrabold text-cream">Amina Wanjiku</p>
                <p className="flex items-center gap-1 text-[11.5px] font-semibold text-cream/55">
                  <MapPin aria-hidden="true" className="h-3 w-3 text-gold" />
                  Kilimani, Nairobi · Kileleshwa Heights
                </p>
              </div>
            </div>
            <span className="chip hidden border border-sage/40 bg-sage/20 text-[#BFE3CB] sm:inline-flex">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
              Demo OTP 123456
            </span>
          </div>
          <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-4 text-center">
            <div className="px-2">
              <p className="display text-2xl text-gold">0%</p>
              <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-cream/45">Rent fees</p>
            </div>
            <div className="px-2">
              <p className="display text-2xl text-gold">KES 1</p>
              <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-cream/45">Per point</p>
            </div>
            <div className="px-2">
              <p className="display text-2xl text-gold">2 km</p>
              <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-cream/45">Reward ring</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Form panel */}
      <section className="paper-grain relative flex min-h-screen flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:justify-end">
          <Logo href="/" className="lg:hidden" />
          <Link href="/" className="btn btn-ghost btn-sm text-ink-2">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-10">
          <div className="w-full max-w-[450px]">
            <div className="mb-6 lg:hidden">
              <span className="chip border border-maroon/10 bg-cream text-maroon">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
                Seeded Kilimani household
              </span>
              <h2 className="display mt-3 text-[2rem] leading-[1.02] text-ink">
                Everything is ready. <span className="display-italic text-maroon">Just sign in.</span>
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Explore a live demo household with rent, rewards, a Tudo Card and a balanced ledger.
              </p>
            </div>

            <LoginForm />

            <p className="mt-6 text-center text-[12.5px] leading-relaxed text-muted">
              Just browsing?{" "}
              <Link href="/#waitlist" className="link-quiet">
                Join the waitlist
              </Link>{" "}
              or{" "}
              <Link href="/" className="link-quiet">
                see how Tudo works
                <ArrowUpRight aria-hidden="true" className="ml-0.5 inline h-3 w-3" />
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="px-5 pb-6 text-center text-[11px] font-semibold text-muted sm:px-8">
          Demo only · fictional balances, merchants and card details · no real money moves
        </div>
      </section>
    </main>
  );
}

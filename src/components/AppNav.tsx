"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  BookOpenCheck,
  CreditCard,
  Gift,
  LayoutDashboard,
  ScanLine,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";

type NavItem = {
  href: string;
  label: string;
  mobileLabel?: string;
  icon: LucideIcon;
  exact?: boolean;
  dot?: boolean;
};

const SIDEBAR_ITEMS: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/app/pay", label: "Pay & Scan", icon: ScanLine },
  { href: "/app/card", label: "Tudo Card", icon: CreditCard },
  { href: "/app/rewards", label: "Rewards", icon: Gift, dot: true },
  { href: "/app/ai", label: "Tudo AI", icon: Sparkles },
  { href: "/app/ledger", label: "Ledger", icon: BookOpenCheck },
];

const MOBILE_ITEMS: NavItem[] = [
  { href: "/app", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/app/pay", label: "Pay", icon: ScanLine },
  { href: "/app/card", label: "Card", icon: CreditCard },
  { href: "/app/rewards", label: "Rewards", icon: Gift, dot: true },
  { href: "/app/ai", label: "Tudo AI", icon: Sparkles },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SidebarNav({ hasPending = false }: { hasPending?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {SIDEBAR_ITEMS.map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[13.5px] font-bold transition",
              active
                ? "bg-cream text-ink shadow-[0_18px_34px_-22px_rgba(0,0,0,0.9)]"
                : "text-cream/62 hover:bg-white/[0.06] hover:text-cream",
            )}
          >
            <span
              className={cn(
                "relative grid h-8 w-8 place-items-center rounded-xl transition",
                active ? "bg-maroon-soft text-maroon" : "bg-white/[0.05] text-cream/70 group-hover:text-cream",
              )}
            >
              <Icon aria-hidden="true" className="h-[17px] w-[17px]" />
              {item.dot && hasPending && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-gold ring-2 ring-night" />
              )}
            </span>
            <span className="flex-1">{item.label}</span>
            {item.dot && hasPending && (
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  active ? "bg-gold" : "bg-gold/90",
                )}
                aria-label="Pending points are maturing"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileBottomNav({ hasPending = false }: { hasPending?: boolean }) {
  const pathname = usePathname();

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 px-3 lg:hidden"
      style={{ paddingBottom: "max(0.7rem, env(safe-area-inset-bottom))" }}
    >
      <nav
        aria-label="Mobile navigation"
        className="mx-auto flex max-w-md items-stretch justify-between gap-0.5 rounded-[26px] border border-white/10 bg-night/95 p-1.5 text-cream shadow-float backdrop-blur-xl"
      >
        {MOBILE_ITEMS.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] px-1 py-2 text-[10px] font-extrabold leading-none transition",
                active ? "bg-cream text-ink shadow-md" : "text-cream/58 hover:text-cream",
              )}
            >
              <span className="relative">
                <Icon
                  aria-hidden="true"
                  className={cn("h-[19px] w-[19px]", active ? "text-maroon" : "text-current")}
                />
                {item.dot && hasPending && (
                  <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-gold ring-2 ring-night" />
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

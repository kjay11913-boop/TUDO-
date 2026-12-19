"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SectionCard({
  eyebrow,
  title,
  actions,
  children,
  className,
}: {
  eyebrow?: string;
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card p-5 sm:p-6", className)}>
      {(eyebrow || title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {eyebrow ? <p className="eyebrow text-maroon">{eyebrow}</p> : null}
            {title ? <h2 className="display mt-1.5 text-2xl text-ink">{title}</h2> : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </header>
      )}
      {children}
    </section>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  tone = "maroon",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "maroon" | "sage" | "gold" | "ink";
}) {
  const toneClass =
    tone === "maroon"
      ? "bg-maroon-soft text-maroon"
      : tone === "sage"
        ? "bg-sage-soft text-sage-deep"
        : tone === "gold"
          ? "bg-gold-soft text-gold-deep"
          : "bg-sand-2 text-ink";
  return (
    <div className="rounded-[24px] border border-sand/80 bg-cream p-5 shadow-soft">
      <p className="eyebrow text-muted">{label}</p>
      <p className={cn("mt-2.5 text-[2rem] leading-none font-bold tabular", toneClass)}>{value}</p>
      {hint ? <p className="mt-2 text-[12px] leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  let tone = "chip-neutral";
  if (/^OPEN|UPCOMING|ACTIVE|SPENDABLE|PENDING|AVAILABLE|UNPAID/i.test(status)) tone = "chip-sage";
  else if (/^PAID|APPLIED|COMPLETED|SUCCESS/i.test(status)) tone = "chip-maroon";
  else if (/^EXPIRED|FAILED|ERROR/i.test(status)) tone = "chip-gold";
  return <span className={cn("chip", tone)}>{status}</span>;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-[24px] border border-dashed border-sand bg-cream/60 p-8 text-center">
      <p className="font-extrabold text-ink">{title}</p>
      {hint ? <p className="mt-1 text-[13px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint ? <p className="mt-1.5 text-[11.5px] font-semibold text-muted">{hint}</p> : null}
    </div>
  );
}

import Link from "next/link";
import { cn } from "@/lib/cn";

export function Logo({
  href = "/",
  tone = "ink",
  compact = false,
  className,
}: {
  href?: string;
  tone?: "ink" | "cream";
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Tudo home"
      className={cn("inline-flex items-center gap-2.5 rounded-xl", className)}
    >
      <span
        className={cn(
          "relative grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-maroon text-cream shadow-[0_10px_20px_-10px_rgba(90,26,38,0.8)]",
          tone === "cream" && "ring-1 ring-white/15",
        )}
        aria-hidden="true"
      >
        <span className="font-display -mt-0.5 text-[25px] font-semibold leading-none">t</span>
        <span className="absolute bottom-[7px] right-[7px] h-1.5 w-1.5 rounded-full bg-gold" />
      </span>
      {!compact && (
        <span
          className={cn(
            "font-display text-[27px] font-semibold leading-none tracking-[-0.045em]",
            tone === "cream" ? "text-cream" : "text-ink",
          )}
        >
          tudo<span className="text-gold">.</span>
        </span>
      )}
    </Link>
  );
}

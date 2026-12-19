"use client";

import { useId, type CSSProperties, type KeyboardEvent } from "react";
import { Snowflake, Wifi } from "lucide-react";
import { cn } from "@/lib/cn";

export type CardVariant = "virtual" | "physical";

export type RevealedCardDetails = {
  pan: string;
  cvv: string;
  expiry: string;
  last4: string;
  demo: boolean;
  notice: string;
};

type TudoCardVisualProps = {
  last4: string;
  expiry: string;
  variant?: CardVariant;
  frozen?: boolean;
  flipped?: boolean;
  revealed?: RevealedCardDetails | null;
  onFlip?: () => void;
  interactive?: boolean;
  className?: string;
  ariaLabel?: string;
};

const FACE_STYLE: CSSProperties = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

function MapPattern({ idPrefix }: { idPrefix: string }) {
  const roads = [
    "M-24 196 C58 168 92 110 170 96 S300 108 432 36",
    "M-12 84 C70 104 112 160 190 176 S320 170 432 206",
    "M112 -12 C126 60 160 98 154 170 S128 232 122 272",
    "M270 -12 C250 62 286 104 276 176 S246 230 254 272",
    "M18 22 C90 44 146 34 204 58 S326 86 392 62",
    "M-22 132 C58 140 96 120 150 138 S260 200 330 168 S390 126 432 138",
    "M44 248 C72 218 100 222 120 244",
    "M318 250 C334 220 372 212 402 236",
  ];
  const blocks = [
    { x: 48, y: 108, w: 36, h: 22, r: -18 },
    { x: 186, y: 120, w: 46, h: 26, r: 14 },
    { x: 306, y: 176, w: 38, h: 24, r: -9 },
    { x: 178, y: 32, w: 30, h: 30, r: 22 },
  ];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 252"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <clipPath id={`${idPrefix}-clip`}>
          <rect width="400" height="252" rx="20" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${idPrefix}-clip)`} fill="none" strokeLinecap="round">
        {/* Debossed shadow layer */}
        <g transform="translate(0.9 1.2)" stroke="#1c070c" strokeOpacity="0.6" strokeWidth="1.7">
          {roads.map((d) => (
            <path key={`s-${d}`} d={d} />
          ))}
          <circle cx="338" cy="64" r="38" />
          <circle cx="338" cy="64" r="25" />
        </g>
        {/* Raised light layer */}
        <g stroke="#f6ddc6" strokeOpacity="0.24" strokeWidth="1.05">
          {roads.map((d) => (
            <path key={`l-${d}`} d={d} />
          ))}
          <circle cx="338" cy="64" r="38" />
          <circle cx="338" cy="64" r="25" />
        </g>
        <g stroke="#f6ddc6" strokeOpacity="0.16" strokeWidth="0.7">
          {blocks.map((block, index) => (
            <rect
              key={index}
              x={block.x}
              y={block.y}
              width={block.w}
              height={block.h}
              rx="4"
              transform={`rotate(${block.r} ${block.x + block.w / 2} ${block.y + block.h / 2})`}
            />
          ))}
          <path d="M212 8 L228 92 M352 112 L382 170 M74 180 L104 240" />
        </g>
        {/* Tiny intersection nodes */}
        <g fill="#f6ddc6" fillOpacity="0.34">
          <circle cx="154" cy="106" r="1.6" />
          <circle cx="276" cy="102" r="1.6" />
          <circle cx="96" cy="152" r="1.5" />
          <circle cx="330" cy="168" r="1.5" />
          <circle cx="204" cy="58" r="1.5" />
          <circle cx="338" cy="26" r="1.5" />
        </g>
      </g>
    </svg>
  );
}

function Chip() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 36"
      className="h-[31px] w-[42px] drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)] sm:h-[35px] sm:w-[47px]"
    >
      <defs>
        <linearGradient id="chip-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4f0e8" />
          <stop offset="38%" stopColor="#c9c5bd" />
          <stop offset="62%" stopColor="#ece8e0" />
          <stop offset="100%" stopColor="#9b9790" />
        </linearGradient>
        <linearGradient id="chip-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="34" rx="7" fill="url(#chip-body)" stroke="#76716a" strokeWidth="0.8" />
      <rect x="2.5" y="2.5" width="43" height="12" rx="5" fill="url(#chip-shine)" />
      <g stroke="#736d66" strokeWidth="1" fill="none" strokeLinecap="round">
        <path d="M0 12.5 H15 M33 12.5 H48" />
        <path d="M0 23.5 H15 M33 23.5 H48" />
        <path d="M15 1 V35 M33 1 V35" />
        <rect x="15" y="11" width="18" height="14" rx="3" />
        <path d="M24 1 V11 M24 25 V35" />
      </g>
    </svg>
  );
}

function BrandCircles() {
  return (
    <div aria-label="Mastercard" className="relative h-[26px] w-[42px]">
      <span className="absolute left-0 top-0 h-[25px] w-[25px] rounded-full bg-[#E8453C]/90" />
      <span className="absolute right-0 top-0 h-[25px] w-[25px] rounded-full bg-[#F3A23B]/85 mix-blend-screen" />
    </div>
  );
}

function CardBack({
  last4,
  revealed,
  patternId,
}: {
  last4: string;
  revealed?: RevealedCardDetails | null;
  patternId: string;
}) {
  return (
    <div
      aria-hidden={true}
      className="absolute inset-0 overflow-hidden rounded-[28px] bg-[linear-gradient(140deg,#6b2231_0%,#5a1a26_45%,#41101a_100%)] shadow-card ring-1 ring-white/10 [transform:rotateY(180deg)] sm:rounded-[30px]"
      style={FACE_STYLE}
    >
      <MapPattern idPrefix={patternId} />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-overlay"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.55) 0.5px, transparent 0.6px)",
          backgroundSize: "3px 3px",
        }}
      />
      {/* Magnetic stripe */}
      <div className="absolute inset-x-0 top-[11%] h-[19%] bg-[linear-gradient(180deg,#120a0c_0%,#1f1517_42%,#0f080a_100%)] shadow-[0_2px_0_rgba(255,255,255,0.08)]" />

      <div className="absolute inset-x-[7%] bottom-[10%] top-[37%] flex flex-col">
        <div className="flex items-stretch overflow-hidden rounded-[7px] bg-[#f5eddf] shadow-[0_1px_0_rgba(255,255,255,0.25)]">
          <div
            className="flex flex-1 items-center px-3"
            style={{
              backgroundImage:
                "repeating-linear-gradient(115deg, rgba(90,26,38,0.08) 0 2px, transparent 2px 8px)",
            }}
          >
            <span className="font-display text-[13px] italic tracking-wide text-[#6f5e51] sm:text-[15px]">
              Tudo demo · not a signature
            </span>
          </div>
          <div className="flex w-[21%] shrink-0 flex-col items-center justify-center border-l border-[#d7cbb9] bg-[#fffaf1] px-1 py-1">
            <span className="text-[7px] font-extrabold uppercase tracking-[0.16em] text-[#7d6e60]">CVV</span>
            <span className="tabular text-[15px] font-extrabold tracking-[0.1em] text-ink sm:text-[17px]">
              {revealed ? revealed.cvv : "•••"}
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex items-end justify-between gap-3 sm:mt-3">
          <div className="min-w-0">
            <p className="text-[8px] font-extrabold uppercase tracking-[0.18em] text-gold sm:text-[9px]">
              Demo card · not a real card
            </p>
            <p className="mt-1 truncate text-[10px] font-semibold leading-snug text-cream/75 sm:text-[11px]">
              Card no. {revealed ? revealed.pan : `•••• •••• •••• ${last4}`}
            </p>
            <p className="mt-0.5 text-[9px] leading-snug text-cream/50 sm:text-[10px]">
              No real account is attached. Revealed details are demo-only.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <BrandCircles />
            <span className="font-display text-[15px] font-semibold leading-none text-cream">
              tudo<span className="text-gold">.</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TudoCardVisual({
  last4,
  expiry,
  variant = "physical",
  frozen = false,
  flipped = false,
  revealed = null,
  onFlip,
  interactive = false,
  className,
  ariaLabel,
}: TudoCardVisualProps) {
  const canFlip = interactive && typeof onFlip === "function";
  const instanceId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const frontPatternId = `tudo-front-${instanceId}`;
  const backPatternId = `tudo-back-${instanceId}`;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!canFlip) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onFlip?.();
    }
  };

  const frontPan = revealed ? revealed.pan : `•••• •••• •••• ${last4}`;
  const frontExpiry = revealed ? revealed.expiry : expiry;

  return (
    <div className={cn("relative w-full select-none", className)} style={{ perspective: "1600px" }}>
      <div
        role={canFlip ? "button" : undefined}
        tabIndex={canFlip ? 0 : undefined}
        aria-label={
          canFlip
            ? (ariaLabel ?? (flipped ? "Show front of Tudo Card" : "Flip Tudo Card to see the back"))
            : undefined
        }
        onClick={canFlip ? onFlip : undefined}
        onKeyDown={canFlip ? handleKeyDown : undefined}
        className={cn(
          "relative aspect-[1.586/1] w-full outline-none transition-transform duration-700 ease-out [transform-style:preserve-3d]",
          canFlip && "cursor-pointer rounded-[28px] sm:rounded-[30px]",
        )}
        style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
      >
        {/* FRONT */}
        <div
          aria-hidden={flipped}
          className="absolute inset-0 overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#6d2432_0%,#5a1a26_46%,#42101b_100%)] shadow-card ring-1 ring-white/10 sm:rounded-[30px]"
          style={FACE_STYLE}
        >
          <MapPattern idPrefix={frontPatternId} />
          {/* Warm highlight + paper grain */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_10%_0%,rgba(255,236,214,0.2),transparent_45%)]" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.25] mix-blend-overlay"
            style={{
              backgroundImage: "radial-gradient(rgba(255,255,255,0.55) 0.5px, transparent 0.6px)",
              backgroundSize: "3px 3px",
            }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-[28px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-18px_36px_rgba(20,4,9,0.22)] sm:rounded-[30px]" />

          <div className="relative z-10 flex h-full flex-col justify-between p-[7%] text-cream">
            <div className="flex items-start justify-between gap-2">
              <span className="font-display text-[25px] font-semibold leading-none tracking-[-0.045em] text-cream sm:text-[29px]">
                tudo<span className="text-gold">.</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[0.16em] text-cream/85 sm:text-[9px]">
                  {variant === "virtual" ? "Virtual" : "Physical"}
                </span>
                <Wifi aria-hidden="true" className="h-[18px] w-[18px] rotate-90 text-cream/80 sm:h-5 sm:w-5" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Chip />
              <div className="text-right">
                <p className="text-[8px] font-extrabold uppercase tracking-[0.22em] text-gold/90 sm:text-[9px]">
                  {variant === "virtual" ? "Instant issue" : "Matte finish"}
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-cream/55 sm:text-[10px]">
                  Debit · KES
                </p>
              </div>
            </div>

            <div>
              <p
                className="tabular whitespace-nowrap font-bold leading-none tracking-[0.105em] text-cream drop-shadow-[0_1px_1px_rgba(20,4,9,0.45)] text-[clamp(15px,4.8vw,21px)]"
                aria-label={revealed ? "Full demo card number" : `Card ending ${last4}`}
              >
                {frontPan}
              </p>
              <div className="mt-[5%] flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[7.5px] font-extrabold uppercase tracking-[0.2em] text-cream/55 sm:text-[8.5px]">
                    Expires
                  </p>
                  <p className="tabular mt-0.5 text-[12px] font-bold tracking-[0.1em] text-cream/95 sm:text-[13px]">
                    {frontExpiry}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <BrandCircles />
                  <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-cream/45 sm:text-[7.5px]">
                    {variant === "virtual" ? "Virtual card" : "Tudo Card"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BACK */}
        <CardBack last4={last4} revealed={revealed} patternId={backPatternId} />
      </div>

      {/* Frozen overlay sits above the flipped card */}
      {frozen && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-[28px] border border-sky-100/50 bg-[linear-gradient(150deg,rgba(226,242,250,0.72),rgba(248,252,255,0.5))] text-[#1f4a60] shadow-card backdrop-blur-[3px] sm:rounded-[30px]"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white/75 shadow-sm">
            <Snowflake aria-hidden="true" className="h-6 w-6" />
          </span>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.22em]">Card frozen</p>
          <p className="text-[11px] font-semibold text-[#2d5a70]/80">No payments or reveals while frozen</p>
        </div>
      )}
    </div>
  );
}

/** Server-safe tiny static card used in decorative contexts if needed. */
export function cardVariantLabel(variant: CardVariant): string {
  return variant === "virtual" ? "Virtual card · ready to use instantly" : "Physical card · matte maroon finish";
}

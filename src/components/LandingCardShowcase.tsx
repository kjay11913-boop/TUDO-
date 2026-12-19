"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Coffee, RotateCw, TrendingUp } from "lucide-react";
import { TudoCardVisual } from "./TudoCard";

export function LandingCardShowcase() {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const frameRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -5, y: px * 7 });
  };

  return (
    <div
      ref={frameRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative mx-auto w-full max-w-[560px]"
    >
      {/* Warm halo + neighborhood rings */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[112%] -translate-x-1/2 -translate-y-1/2">
        <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#f0d9c0_0%,#ead7c7_38%,rgba(246,241,232,0)_72%)] opacity-80" />
        <div className="absolute inset-[3%] rounded-full border border-maroon/10" />
        <div className="absolute inset-[20%] rounded-full border border-dashed border-maroon/15" />
        <div className="absolute inset-[37%] rounded-full border border-gold/25" />
        <div className="dot-grid absolute inset-[17%] rounded-full opacity-40 [mask-image:radial-gradient(circle,black_35%,transparent_72%)]" />
      </div>

      <div
        className="relative z-10 px-3 pb-12 pt-12 transition-transform duration-300 ease-out sm:px-8 sm:pb-14 sm:pt-14"
        style={{
          transform: `perspective(1500px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        <TudoCardVisual
          last4="4821"
          expiry="08/29"
          variant="physical"
          flipped={flipped}
          onFlip={() => setFlipped((value) => !value)}
          interactive
          ariaLabel={flipped ? "Show the front of the Tudo Card" : "Flip the Tudo Card to see the back"}
        />
      </div>

      {/* Floating tile: merchant multiplier */}
      <div className="glass absolute left-0 top-1 z-20 flex items-center gap-2.5 rounded-2xl p-2.5 pr-3.5 sm:left-1 sm:top-2 sm:gap-3 sm:p-3 sm:pr-4">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-soft text-gold-deep sm:h-10 sm:w-10">
          <Coffee aria-hidden="true" className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
        </span>
        <div>
          <p className="text-[11px] font-extrabold leading-tight text-ink sm:text-xs">Kahawa Corner</p>
          <p className="text-[10px] font-semibold leading-tight text-muted sm:text-[11px]">3× points · 770 m away</p>
        </div>
      </div>

      {/* Floating tile: rent reward */}
      <div className="glass absolute bottom-10 right-0 z-20 flex items-center gap-2.5 rounded-2xl p-2.5 pr-3.5 sm:right-0 sm:p-3 sm:pr-4">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-sage-soft text-sage-deep sm:h-10 sm:w-10">
          <TrendingUp aria-hidden="true" className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
        </span>
        <div>
          <p className="tabular text-[12px] font-extrabold leading-tight text-ink sm:text-sm">+260 TudoPoints</p>
          <p className="text-[10px] font-semibold leading-tight text-muted sm:text-[11px]">Rent reward landed</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((value) => !value)}
        className="relative z-20 mx-auto flex items-center gap-2 rounded-full border border-sand bg-cream/80 px-4 py-2 text-[11px] font-bold text-ink-2 shadow-sm backdrop-blur transition hover:border-maroon/30 hover:bg-white"
      >
        <RotateCw aria-hidden="true" className="h-3.5 w-3.5" />
        {flipped ? "Tap to see the front" : "Tap the card to flip it"}
      </button>
    </div>
  );
}

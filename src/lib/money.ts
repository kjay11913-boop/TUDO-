export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-KE").format(value);
}

/** Formats integer KES cents as a clean KES display string. */
export function formatKes(minor: number, options: { compact?: boolean; decimals?: boolean } = {}): string {
  const value = minor / 100;
  const abs = Math.abs(value);

  if (options.compact && abs >= 1_000_000) {
    const millions = value / 1_000_000;
    return `KES ${millions.toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (options.compact && abs >= 10_000) {
    const thousands = value / 1_000;
    return `KES ${thousands.toFixed(1).replace(/\.0$/, "")}k`;
  }

  const hasFraction = options.decimals || Math.abs(value % 1) > 0.0001;
  const formatted = new Intl.NumberFormat("en-KE", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
  return `KES ${formatted}`;
}

/** Points are pegged 1:1 to KES; this renders the KES-equivalent value. */
export function formatPointsValue(points: number): string {
  return formatKes(points * 100);
}

export function formatPoints(points: number): string {
  return `${formatNumber(points)} pts`;
}

export function formatSignedPoints(points: number): string {
  if (points === 0) return "0 pts";
  return `${points > 0 ? "+" : "−"}${formatNumber(Math.abs(points))} pts`;
}

/** Parses a user-entered KES amount into integer cents. Returns null if invalid. */
export function kesInputToMinor(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

export function minorToKesInput(minor: number): string {
  const value = minor / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function percentLabel(bps: number): string {
  if (bps === 0) return "0%";
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
}

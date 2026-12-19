export const NAIROBI_TZ = "Africa/Nairobi";

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return next;
}

export function nairobiParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: NAIROBI_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** 09:00 Africa/Nairobi on the next occurrence of `day` (1–28). */
export function nextMonthlyDue(day: number, from: Date = new Date()): Date {
  const safeDay = Math.min(Math.max(Math.trunc(day), 1), 28);
  const { year, month, day: today } = nairobiParts(from);
  const targetMonthIndex = month - 1 + (safeDay <= today ? 1 : 0);
  // 09:00 EAT = 06:00 UTC (Nairobi has no DST).
  return new Date(Date.UTC(year, targetMonthIndex, safeDay, 6, 0, 0, 0));
}

/** Next occurrence of `day` one month after a known due date, guaranteed in the future. */
export function nextMonthlyAfter(dueDate: Date, from: Date = new Date()): Date {
  let next = addMonths(dueDate, 1);
  while (next.getTime() <= from.getTime()) {
    next = addMonths(next, 1);
  }
  return next;
}

export function formatDate(
  input: Date | string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
): string {
  return new Intl.DateTimeFormat("en-KE", { timeZone: NAIROBI_TZ, ...options }).format(new Date(input));
}

export function formatDayMonth(input: Date | string): string {
  return formatDate(input, { day: "numeric", month: "short" });
}

export function formatLongDate(input: Date | string): string {
  return formatDate(input, { weekday: "long", day: "numeric", month: "long" });
}

export function formatTime(input: Date | string): string {
  return formatDate(input, { hour: "numeric", minute: "2-digit" });
}

export function monthLabel(input: Date | string): string {
  return formatDate(input, { month: "long", year: "numeric" });
}

function nairobiDateKey(input: Date | string): string {
  const { year, month, day } = nairobiParts(new Date(input));
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Calendar-day difference in Africa/Nairobi (target - now). */
export function calendarDayDiff(target: Date | string, now: Date = new Date()): number {
  const a = Date.parse(`${nairobiDateKey(now)}T00:00:00Z`);
  const b = Date.parse(`${nairobiDateKey(target)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function dueInLabel(target: Date | string, now: Date = new Date()): string {
  const diff = calendarDayDiff(target, now);
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff > 1) return `Due in ${diff} days`;
  if (diff === -1) return "1 day overdue";
  return `${Math.abs(diff)} days overdue`;
}

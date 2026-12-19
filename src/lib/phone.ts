/** Normalizes a Kenyan mobile number to 2547XXXXXXXX / 2541XXXXXXXX. */
export function normalizeKenyanPhone(input: string): string | null {
  let digits = input.replace(/[^\d]/g, "");
  if (!digits) return null;

  if (digits.startsWith("254")) {
    // already in international format
  } else if (digits.startsWith("0")) {
    digits = `254${digits.slice(1)}`;
  } else if (digits.length === 9 && /^[71]/.test(digits)) {
    digits = `254${digits}`;
  }

  if (!/^254(7\d{8}|1\d{8})$/.test(digits)) return null;
  return digits;
}

export function prettyPhone(normalized: string): string {
  const local = normalized.startsWith("254") ? normalized.slice(3) : normalized;
  if (local.length !== 9) return normalized;
  return `+254 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

export function maskPhone(normalized: string): string {
  const local = normalized.startsWith("254") ? normalized.slice(3) : normalized;
  if (local.length !== 9) return "+254 ••• ••• •••";
  return `+254 ${local.slice(0, 3)} ••• ${local.slice(6)}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

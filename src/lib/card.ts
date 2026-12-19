/**
 * Demo-only card credentials. Real PAN and CVV are never written to the
 * database or logs; CardAccount stores only last4, expiry and freeze state.
 * This module must only be imported by server code.
 */
export const DEMO_CARD_PAN = "5412759012844821";
export const DEMO_CARD_CVV = "482";
export const DEMO_CARD_NOTICE = "Demo card details — no real card is issued and no funds can be spent.";

export function formatPan(pan: string): string {
  return pan.replace(/(.{4})/g, "$1 ").trim();
}

export function cardExpiryLabel(expMonth: number, expYear: number): string {
  return `${String(expMonth).padStart(2, "0")}/${String(expYear).slice(-2)}`;
}

export function deriveDemoCardDetails(card: { last4: string; expMonth: number; expYear: number }) {
  return {
    pan: formatPan(DEMO_CARD_PAN),
    cvv: DEMO_CARD_CVV,
    expiry: cardExpiryLabel(card.expMonth, card.expYear),
    last4: card.last4,
    brand: "Mastercard",
    demo: true,
    notice: DEMO_CARD_NOTICE,
  };
}

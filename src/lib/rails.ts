import {
  EXTERNAL_CARD_FEE_BPS,
  MERCHANT_BASE_EARN_RATE,
  MERCHANT_NETWORK_FEE_BPS,
  RENT_EARN_RATE,
  type PaymentKind,
  type Rail,
} from "./constants";
import { percentLabel } from "./money";

export type QuoteInput = {
  kind: PaymentKind;
  amountMinor: number;
  rail: Rail;
  billCreditMinor?: number;
};

export type PaymentQuote = {
  kind: PaymentKind;
  rail: Rail;
  amountMinor: number;
  feeMinor: number;
  feeBps: number;
  feeLabel: string;
  isExternal: boolean;
  feeFree: boolean;
  totalBeforeCreditMinor: number;
  billCreditAvailableMinor: number;
  creditAppliedMinor: number;
  memberPayableMinor: number;
  pointsEarn: number;
  pointsValueMinor: number;
  externalNotice: string | null;
};

/**
 * Pure fee/points quote shared by client previews and the server.
 * Server always recalculates before posting to the ledger.
 *
 * Fee policy:
 * - Residential rent/utility rails (M-Pesa, Bank): 0% Tudo fee.
 * - External card method (Tudo Card): 1.5% cost-recovery fee, disclosed before payment.
 * - Rent on any rail earns 0.5% back in TudoPoints (Tudo-funded, PENDING).
 * - Utility payments earn 0 points.
 */
export function calculateQuote(input: QuoteInput): PaymentQuote {
  const amountMinor = Math.max(0, Math.trunc(input.amountMinor));
  const isExternal = input.rail === "TUDO_CARD";
  const feeBps = isExternal ? EXTERNAL_CARD_FEE_BPS : 0;
  const feeMinor = isExternal ? Math.round((amountMinor * feeBps) / 10_000) : 0;
  const totalBeforeCreditMinor = amountMinor + feeMinor;
  const billCreditAvailableMinor = Math.max(0, Math.trunc(input.billCreditMinor ?? 0));
  const creditAppliedMinor = Math.min(billCreditAvailableMinor, totalBeforeCreditMinor);
  const memberPayableMinor = totalBeforeCreditMinor - creditAppliedMinor;
  const pointsEarn =
    input.kind === "RENT" ? Math.floor((amountMinor / 100) * RENT_EARN_RATE) : 0;
  const pointsValueMinor = pointsEarn * 100;

  return {
    kind: input.kind,
    rail: input.rail,
    amountMinor,
    feeMinor,
    feeBps,
    feeLabel: feeMinor === 0 ? "Fee-free residential rail" : `${percentLabel(feeBps)} external method cost recovery`,
    isExternal,
    feeFree: feeMinor === 0,
    totalBeforeCreditMinor,
    billCreditAvailableMinor,
    creditAppliedMinor,
    memberPayableMinor,
    pointsEarn,
    pointsValueMinor,
    externalNotice: isExternal
      ? `Tudo Card is an external payment method for ${input.kind === "RENT" ? "rent" : "bills"} and carries a ${percentLabel(EXTERNAL_CARD_FEE_BPS)} cost-recovery fee. Use M-Pesa or bank transfer for the fee-free residential rail.`
      : null,
  };
}

export type MerchantRewardBreakdown = {
  points: number;
  pointsValueMinor: number;
  networkFeeMinor: number;
  merchantPayoutMinor: number;
};

/**
 * Zero-hardware merchant payment economics:
 * - Member pays the sticker amount (no member fee).
 * - Merchant funds points and a 2.5% network fee from settlement.
 */
export function calculateMerchantReward(amountMinor: number, earnMultiplier: number): MerchantRewardBreakdown {
  const amount = Math.max(0, Math.trunc(amountMinor));
  const points = Math.floor((amount / 100) * MERCHANT_BASE_EARN_RATE * earnMultiplier);
  const pointsValueMinor = points * 100;
  const networkFeeMinor = Math.round((amount * MERCHANT_NETWORK_FEE_BPS) / 10_000);
  const merchantPayoutMinor = Math.max(0, amount - networkFeeMinor - pointsValueMinor);

  return { points, pointsValueMinor, networkFeeMinor, merchantPayoutMinor };
}

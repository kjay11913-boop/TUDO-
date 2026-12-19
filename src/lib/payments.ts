import {
  MERCHANT_MATURE_HOURS,
  RENT_MATURE_HOURS,
  REWARD_EXPIRY_MONTHS,
  type QrRail,
  type Rail,
} from "./constants";
import { addHours, addMonths, monthLabel, nextMonthlyAfter, nextMonthlyDue } from "./dates";
import type { PaymentReceiptDTO } from "./dto";
import { AppError } from "./errors";
import { postJournal, type DbTx, type JournalLineInput } from "./ledger";
import { formatKes } from "./money";
import { calculateMerchantReward, calculateQuote, type PaymentQuote } from "./rails";
import {
  awardTudoPoints,
  consumeBillCredit,
  createRewardLotRecord,
  getAvailableBillCredit,
  runRewardMaintenance,
} from "./rewards";

type BaseInput = {
  userId: string;
  householdId: string;
  idempotencyKey: string;
  now?: Date;
};

async function findIdempotentPayment(tx: DbTx, key: string, userId: string, expectedKind: string) {
  const existing = await tx.transaction.findUnique({ where: { idempotencyKey: key } });
  if (!existing) return null;
  if (existing.userId !== userId || existing.kind !== expectedKind || existing.rail === "INTERNAL") {
    throw new AppError(
      "IDEMPOTENCY_CONFLICT",
      "This request key was already used for a different action.",
      409,
    );
  }
  return existing;
}

export type RentPaymentInput = BaseInput & {
  propertyId: string;
  amountMinor: number;
  rail: Rail;
  /** Seed/history use: suppress automatic next-cycle obligation creation. */
  createNextObligation?: boolean;
};

export async function payRent(tx: DbTx, input: RentPaymentInput) {
  const now = input.now ?? new Date();
  const duplicate = await findIdempotentPayment(tx, input.idempotencyKey, input.userId, "RENT_PAYMENT");
  if (duplicate) {
    const rewardLot = await tx.rewardLot.findFirst({ where: { sourceTransactionId: duplicate.id } });
    return { payment: duplicate, quote: null as PaymentQuote | null, rewardLot, nextObligation: null, duplicate: true };
  }

  const property = await tx.property.findFirst({
    where: { id: input.propertyId, householdId: input.householdId },
  });
  if (!property) {
    throw new AppError("PROPERTY_NOT_FOUND", "That property is not on your household account.", 404);
  }

  const obligation = await tx.obligation.findFirst({
    where: {
      householdId: input.householdId,
      propertyId: property.id,
      type: "RENT",
      status: { in: ["OPEN", "UPCOMING"] },
    },
    orderBy: { dueDate: "asc" },
  });

  if (obligation && input.amountMinor < obligation.amountDueMinor) {
    throw new AppError(
      "RENT_BELOW_BALANCE",
      `This cycle's rent balance is ${formatKes(obligation.amountDueMinor)}. Enter at least that amount to clear the cycle.`,
      400,
      { balanceMinor: obligation.amountDueMinor },
    );
  }

  await runRewardMaintenance(tx, { userId: input.userId, householdId: input.householdId, now });
  const billCreditMinor = await getAvailableBillCredit(tx, input.userId, input.householdId);
  const quote = calculateQuote({
    kind: "RENT",
    amountMinor: input.amountMinor,
    rail: input.rail,
    billCreditMinor,
  });

  const periodLabel = obligation?.periodLabel ?? monthLabel(obligation?.dueDate ?? nextMonthlyDue(property.dueDay, now));
  const dueDate = obligation?.dueDate ?? nextMonthlyDue(property.dueDay, now);

  const lines: JournalLineInput[] = [];
  if (quote.memberPayableMinor > 0) {
    lines.push({
      account: "CASH",
      direction: "DEBIT",
      amountMinor: quote.memberPayableMinor,
      memo: `Rent funded via ${input.rail}`,
    });
  }
  if (quote.creditAppliedMinor > 0) {
    lines.push({
      account: "BILL_CREDITS_LIABILITY",
      direction: "DEBIT",
      amountMinor: quote.creditAppliedMinor,
      memo: "TudoPoints bill credit applied",
    });
  }
  lines.push({
    account: "LANDLORD_PAYABLE",
    direction: "CREDIT",
    amountMinor: quote.amountMinor,
    memo: `${property.landlordName} · ${property.name} · ${periodLabel}`,
  });
  if (quote.feeMinor > 0) {
    lines.push({
      account: "EXTERNAL_CARD_FEE_REVENUE",
      direction: "CREDIT",
      amountMinor: quote.feeMinor,
      memo: "External card cost-recovery fee",
    });
  }

  const payment = await postJournal(tx, {
    idempotencyKey: input.idempotencyKey,
    userId: input.userId,
    householdId: input.householdId,
    obligationId: obligation?.id ?? null,
    kind: "RENT_PAYMENT",
    rail: input.rail,
    amountMinor: quote.amountMinor,
    feeMinor: quote.feeMinor,
    creditAppliedMinor: quote.creditAppliedMinor,
    totalMinor: quote.memberPayableMinor,
    pointsDelta: 0,
    description: `Rent · ${property.name} · ${periodLabel}`,
    createdAt: now,
    metadata: {
      propertyId: property.id,
      propertyName: property.name,
      unitLabel: property.unitLabel,
      landlordName: property.landlordName,
      landlordPhone: property.landlordPhone,
      periodLabel,
      dueDate: dueDate.toISOString(),
      feeBps: quote.feeBps,
      feeLabel: quote.feeLabel,
      pointsEarn: quote.pointsEarn,
      billCreditAppliedMinor: quote.creditAppliedMinor,
    },
    lines,
  });

  if (quote.creditAppliedMinor > 0) {
    const applied = await consumeBillCredit(tx, {
      userId: input.userId,
      householdId: input.householdId,
      maxMinor: quote.creditAppliedMinor,
      paymentTransactionId: payment.id,
      now,
    });
    if (applied !== quote.creditAppliedMinor) {
      throw new AppError("BILL_CREDIT_MISMATCH", "Bill credit changed while paying. Please try again.", 409);
    }
  }

  if (obligation) {
    await tx.obligation.update({
      where: { id: obligation.id },
      data: { status: "PAID", paidAt: now },
    });
  }

  let nextObligation = null;
  if (input.createNextObligation !== false) {
    const nextDue = obligation ? nextMonthlyAfter(obligation.dueDate, now) : nextMonthlyDue(property.dueDay, now);
    const alreadyScheduled = await tx.obligation.findFirst({
      where: {
        householdId: input.householdId,
        propertyId: property.id,
        type: "RENT",
        dueDate: nextDue,
      },
    });
    if (!alreadyScheduled) {
      nextObligation = await tx.obligation.create({
        data: {
          household: { connect: { id: input.householdId } },
          property: { connect: { id: property.id } },
          type: "RENT",
          providerName: property.landlordName,
          periodLabel: monthLabel(nextDue),
          amountDueMinor: property.monthlyRentMinor,
          dueDate: nextDue,
          status: "OPEN",
        },
      });
    }
  }

  let rewardLot = null;
  if (quote.pointsEarn > 0) {
    const earned = await awardTudoPoints(tx, {
      userId: input.userId,
      householdId: input.householdId,
      points: quote.pointsEarn,
      title: `Rent rewards · ${property.name}`,
      sourceType: "RENT_PAYMENT",
      sourceId: property.id,
      sourceTransactionId: payment.id,
      description: `Earned ${quote.pointsEarn} TudoPoints · ${property.name} rent`,
      now,
      earnedAt: now,
      matureHours: RENT_MATURE_HOURS,
      expiresAt: addMonths(now, REWARD_EXPIRY_MONTHS),
      idempotencyKey: `${input.idempotencyKey}:reward`,
      metadata: { propertyId: property.id, propertyName: property.name, amountMinor: quote.amountMinor },
    });
    rewardLot = earned.lot;
  }

  return { payment, quote, rewardLot, nextObligation, duplicate: false };
}

export type UtilityPaymentInput = BaseInput & {
  obligationId: string;
  rail: Rail;
};

export async function payUtility(tx: DbTx, input: UtilityPaymentInput) {
  const now = input.now ?? new Date();
  const duplicate = await findIdempotentPayment(tx, input.idempotencyKey, input.userId, "UTILITY_PAYMENT");
  if (duplicate) {
    return { payment: duplicate, quote: null as PaymentQuote | null, obligation: null, duplicate: true };
  }

  const obligation = await tx.obligation.findFirst({
    where: { id: input.obligationId, householdId: input.householdId },
  });
  if (!obligation) {
    throw new AppError("BILL_NOT_FOUND", "That bill is not on your household account.", 404);
  }
  if (obligation.type === "RENT") {
    throw new AppError("INVALID_BILL", "Use the rent flow to pay rent.", 400);
  }
  if (obligation.status === "PAID") {
    throw new AppError("BILL_ALREADY_PAID", "This bill has already been paid.", 409);
  }

  await runRewardMaintenance(tx, { userId: input.userId, householdId: input.householdId, now });
  const billCreditMinor = await getAvailableBillCredit(tx, input.userId, input.householdId);
  const quote = calculateQuote({
    kind: "UTILITY",
    amountMinor: obligation.amountDueMinor,
    rail: input.rail,
    billCreditMinor,
  });

  const lines: JournalLineInput[] = [];
  if (quote.memberPayableMinor > 0) {
    lines.push({
      account: "CASH",
      direction: "DEBIT",
      amountMinor: quote.memberPayableMinor,
      memo: `Utility funded via ${input.rail}`,
    });
  }
  if (quote.creditAppliedMinor > 0) {
    lines.push({
      account: "BILL_CREDITS_LIABILITY",
      direction: "DEBIT",
      amountMinor: quote.creditAppliedMinor,
      memo: "TudoPoints bill credit applied",
    });
  }
  lines.push({
    account: "UTILITY_BILLER_PAYABLE",
    direction: "CREDIT",
    amountMinor: quote.amountMinor,
    memo: `${obligation.providerName} · ${obligation.periodLabel}`,
  });
  if (quote.feeMinor > 0) {
    lines.push({
      account: "EXTERNAL_CARD_FEE_REVENUE",
      direction: "CREDIT",
      amountMinor: quote.feeMinor,
      memo: "External card cost-recovery fee",
    });
  }

  const payment = await postJournal(tx, {
    idempotencyKey: input.idempotencyKey,
    userId: input.userId,
    householdId: input.householdId,
    obligationId: obligation.id,
    kind: "UTILITY_PAYMENT",
    rail: input.rail,
    amountMinor: quote.amountMinor,
    feeMinor: quote.feeMinor,
    creditAppliedMinor: quote.creditAppliedMinor,
    totalMinor: quote.memberPayableMinor,
    pointsDelta: 0,
    description: `${obligation.providerName} · ${obligation.periodLabel}`,
    createdAt: now,
    metadata: {
      obligationId: obligation.id,
      providerName: obligation.providerName,
      billType: obligation.type,
      periodLabel: obligation.periodLabel,
      dueDate: obligation.dueDate.toISOString(),
      feeBps: quote.feeBps,
      feeLabel: quote.feeLabel,
      billCreditAppliedMinor: quote.creditAppliedMinor,
    },
    lines,
  });

  if (quote.creditAppliedMinor > 0) {
    const applied = await consumeBillCredit(tx, {
      userId: input.userId,
      householdId: input.householdId,
      maxMinor: quote.creditAppliedMinor,
      paymentTransactionId: payment.id,
      now,
    });
    if (applied !== quote.creditAppliedMinor) {
      throw new AppError("BILL_CREDIT_MISMATCH", "Bill credit changed while paying. Please try again.", 409);
    }
  }

  const updated = await tx.obligation.update({
    where: { id: obligation.id },
    data: { status: "PAID", paidAt: now },
  });

  return { payment, quote, obligation: updated, duplicate: false };
}

export type MerchantPaymentInput = BaseInput & {
  merchantId: string;
  amountMinor: number;
  rail: QrRail;
};

/**
 * Zero-hardware KE-QR / M-Pesa merchant payment.
 *
 * Journal 1 — member funds the sticker amount (no member fee):
 *   Dr Cash & clearing                    amount
 *   Cr Merchant settlement clearing       amount
 *
 * Journal 2 — settlement, network fee and merchant-funded points:
 *   Dr Merchant settlement clearing       amount
 *   Cr Merchant payable                   payout
 *   Cr Merchant network fees              network fee
 *   Cr TudoPoints liability               points value
 */
export async function payMerchant(tx: DbTx, input: MerchantPaymentInput) {
  const now = input.now ?? new Date();
  const duplicate = await findIdempotentPayment(tx, input.idempotencyKey, input.userId, "KE_QR_PAYMENT");
  if (duplicate) {
    return {
      payment: duplicate,
      settlement: null,
      rewardLot: null,
      reward: null as ReturnType<typeof calculateMerchantReward> | null,
      merchant: null,
      duplicate: true,
    };
  }

  const merchant = await tx.merchant.findFirst({ where: { id: input.merchantId, isActive: true } });
  if (!merchant) {
    throw new AppError("MERCHANT_NOT_FOUND", "That neighborhood merchant is not active on Tudo.", 404);
  }

  const reward = calculateMerchantReward(input.amountMinor, merchant.earnMultiplier);

  const payment = await postJournal(tx, {
    idempotencyKey: input.idempotencyKey,
    userId: input.userId,
    householdId: input.householdId,
    merchantId: merchant.id,
    kind: "KE_QR_PAYMENT",
    rail: input.rail,
    amountMinor: input.amountMinor,
    feeMinor: 0,
    creditAppliedMinor: 0,
    totalMinor: input.amountMinor,
    pointsDelta: 0,
    description: `Paid ${merchant.name} · KE-QR`,
    createdAt: now,
    metadata: {
      merchantId: merchant.id,
      merchantName: merchant.name,
      category: merchant.category,
      tillCode: merchant.tillCode,
      area: merchant.area,
      earnMultiplier: merchant.earnMultiplier,
      expectedPoints: reward.points,
      pointsPending: true,
    },
    lines: [
      {
        account: "CASH",
        direction: "DEBIT",
        amountMinor: input.amountMinor,
        memo: `KE-QR payment funded via ${input.rail}`,
      },
      {
        account: "MERCHANT_SETTLEMENT_CLEARING",
        direction: "CREDIT",
        amountMinor: input.amountMinor,
        memo: `${merchant.name} · pending settlement`,
      },
    ],
  });

  const settlementLines: JournalLineInput[] = [
    {
      account: "MERCHANT_SETTLEMENT_CLEARING",
      direction: "DEBIT",
      amountMinor: input.amountMinor,
      memo: `Settle ${merchant.name} · ${payment.reference}`,
    },
  ];
  if (reward.merchantPayoutMinor > 0) {
    settlementLines.push({
      account: "MERCHANT_PAYABLE",
      direction: "CREDIT",
      amountMinor: reward.merchantPayoutMinor,
      memo: `${merchant.name} net payout`,
    });
  }
  if (reward.networkFeeMinor > 0) {
    settlementLines.push({
      account: "MERCHANT_NETWORK_FEE_REVENUE",
      direction: "CREDIT",
      amountMinor: reward.networkFeeMinor,
      memo: "2.5% merchant network fee",
    });
  }
  if (reward.pointsValueMinor > 0) {
    settlementLines.push({
      account: "TUDO_POINTS_LIABILITY",
      direction: "CREDIT",
      amountMinor: reward.pointsValueMinor,
      memo: `Merchant-funded points · ${reward.points} pts`,
    });
  }

  const settlement = await postJournal(tx, {
    idempotencyKey: `${input.idempotencyKey}:earn`,
    userId: input.userId,
    householdId: input.householdId,
    merchantId: merchant.id,
    kind: "REWARD_EARN",
    rail: "INTERNAL",
    amountMinor: 0,
    feeMinor: 0,
    creditAppliedMinor: 0,
    totalMinor: 0,
    pointsDelta: reward.points,
    description: `Earned ${reward.points} TudoPoints · ${merchant.name}`,
    createdAt: now,
    metadata: {
      merchantId: merchant.id,
      merchantName: merchant.name,
      paymentTransactionId: payment.id,
      amountMinor: input.amountMinor,
      earnMultiplier: merchant.earnMultiplier,
      networkFeeMinor: reward.networkFeeMinor,
      pointsValueMinor: reward.pointsValueMinor,
      merchantPayoutMinor: reward.merchantPayoutMinor,
      points: reward.points,
    },
    lines: settlementLines,
  });

  let rewardLot = null;
  if (reward.points > 0) {
    rewardLot = await createRewardLotRecord(tx, {
      userId: input.userId,
      householdId: input.householdId,
      sourceType: "KE_QR_PAYMENT",
      sourceId: merchant.id,
      sourceTransactionId: settlement.id,
      title: `${merchant.name} · ${merchant.earnMultiplier}×`,
      funder: "MERCHANT",
      points: reward.points,
      state: "PENDING",
      earnedAt: now,
      maturesAt: addHours(now, MERCHANT_MATURE_HOURS),
      expiresAt: addMonths(now, REWARD_EXPIRY_MONTHS),
    });
  }

  return { payment, settlement, rewardLot, reward, merchant, duplicate: false };
}

export function toPaymentReceipt(transaction: {
  id: string;
  reference: string;
  kind: string;
  rail: string;
  status: string;
  amountMinor: number;
  feeMinor: number;
  creditAppliedMinor: number;
  totalMinor: number;
  pointsDelta: number;
  description: string;
  createdAt: Date;
}): PaymentReceiptDTO {
  return {
    id: transaction.id,
    reference: transaction.reference,
    kind: transaction.kind,
    rail: transaction.rail,
    status: transaction.status,
    amountMinor: transaction.amountMinor,
    feeMinor: transaction.feeMinor,
    creditAppliedMinor: transaction.creditAppliedMinor,
    totalMinor: transaction.totalMinor,
    pointsDelta: transaction.pointsDelta,
    description: transaction.description,
    createdAt: transaction.createdAt.toISOString(),
  };
}

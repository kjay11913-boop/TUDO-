import {
  MIN_REDEMPTION_POINTS,
  POINT_VALUE_MINOR,
  REWARD_EXPIRY_MONTHS,
} from "./constants";
import { addDays, addHours, addMonths } from "./dates";
import { AppError } from "./errors";
import { postJournal, type DbTx } from "./ledger";

export type RewardSourceType =
  | "RENT_PAYMENT"
  | "KE_QR_PAYMENT"
  | "REFERRAL"
  | "WELCOME_BONUS"
  | "PROMO";

export type RewardFunder = "TUDO" | "MERCHANT" | "PARTNER";

export type RewardLotRecordInput = {
  userId: string;
  householdId: string;
  sourceType: RewardSourceType;
  sourceId?: string | null;
  sourceTransactionId?: string | null;
  title: string;
  funder: RewardFunder;
  points: number;
  state?: "PENDING" | "SPENDABLE" | "EXPIRED";
  earnedAt?: Date;
  maturesAt: Date;
  expiresAt: Date;
};

export async function ensureRewardAccount(tx: DbTx, householdId: string) {
  return tx.rewardAccount.upsert({
    where: { householdId },
    update: {},
    create: { household: { connect: { id: householdId } } },
  });
}

/** Creates the lot record only. The matching ledger credit must already exist. */
export async function createRewardLotRecord(tx: DbTx, input: RewardLotRecordInput) {
  if (!Number.isInteger(input.points) || input.points <= 0) {
    throw new AppError("INVALID_REWARD_POINTS", "Reward points must be a positive integer.", 500);
  }
  const account = await ensureRewardAccount(tx, input.householdId);
  return tx.rewardLot.create({
    data: {
      rewardAccountId: account.id,
      userId: input.userId,
      householdId: input.householdId,
      sourceType: input.sourceType,
      sourceId: input.sourceId ?? null,
      sourceTransactionId: input.sourceTransactionId ?? null,
      title: input.title,
      funder: input.funder,
      pointsOriginal: input.points,
      pointsRemaining: input.points,
      pointsUsed: 0,
      state: input.state ?? "PENDING",
      earnedAt: input.earnedAt ?? new Date(),
      maturesAt: input.maturesAt,
      expiresAt: input.expiresAt,
    },
  });
}

export type AwardTudoPointsInput = {
  userId: string;
  householdId: string;
  points: number;
  title: string;
  sourceType: RewardSourceType;
  sourceId?: string | null;
  sourceTransactionId?: string | null;
  description?: string;
  now: Date;
  earnedAt?: Date;
  maturesAt?: Date;
  matureHours?: number;
  expiresAt?: Date;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Tudo-funded points: debits Reward Expense and credits TudoPoints liability,
 * then creates a PENDING lot. Partner/merchant-funded points are credited by
 * the settlement journal in the payment flow instead.
 */
export async function awardTudoPoints(tx: DbTx, input: AwardTudoPointsInput) {
  if (!Number.isInteger(input.points) || input.points <= 0) {
    return { journal: null, lot: null };
  }

  const valueMinor = input.points * POINT_VALUE_MINOR;
  const earnedAt = input.earnedAt ?? input.now;
  const maturesAt = input.maturesAt ?? addHours(earnedAt, input.matureHours ?? 24);
  const expiresAt = input.expiresAt ?? addMonths(earnedAt, REWARD_EXPIRY_MONTHS);

  const journal = await postJournal(tx, {
    idempotencyKey: input.idempotencyKey ?? null,
    userId: input.userId,
    householdId: input.householdId,
    kind: "REWARD_EARN",
    rail: "INTERNAL",
    amountMinor: 0,
    totalMinor: 0,
    pointsDelta: input.points,
    description: input.description ?? `Earned ${input.points} TudoPoints · ${input.title}`,
    createdAt: input.now,
    metadata: {
      sourceType: input.sourceType,
      points: input.points,
      valueMinor,
      funder: "TUDO",
      ...(input.metadata ?? {}),
    },
    lines: [
      { account: "REWARD_EXPENSE", direction: "DEBIT", amountMinor: valueMinor, memo: `Reward cost · ${input.title}` },
      {
        account: "TUDO_POINTS_LIABILITY",
        direction: "CREDIT",
        amountMinor: valueMinor,
        memo: `Points issued · ${input.title}`,
      },
    ],
  });

  const lot = await createRewardLotRecord(tx, {
    userId: input.userId,
    householdId: input.householdId,
    sourceType: input.sourceType,
    sourceId: input.sourceId ?? null,
    sourceTransactionId: input.sourceTransactionId ?? journal.id,
    title: input.title,
    funder: "TUDO",
    points: input.points,
    earnedAt,
    maturesAt,
    expiresAt,
  });

  return { journal, lot };
}

/**
 * Idempotent reward maintenance:
 * 1. Any active lot past expiresAt is expired and removed from the liability.
 * 2. Any PENDING lot whose maturity time has passed becomes SPENDABLE.
 */
export async function runRewardMaintenance(
  tx: DbTx,
  input: { userId: string; householdId: string; now?: Date },
) {
  const now = input.now ?? new Date();

  const overdue = await tx.rewardLot.findMany({
    where: {
      userId: input.userId,
      householdId: input.householdId,
      pointsRemaining: { gt: 0 },
      expiresAt: { lte: now },
    },
    orderBy: { expiresAt: "asc" },
  });

  let expiredPoints = 0;
  for (const lot of overdue) {
    const remaining = lot.pointsRemaining;
    const valueMinor = remaining * POINT_VALUE_MINOR;
    await postJournal(tx, {
      idempotencyKey: `expire:${lot.id}`,
      userId: input.userId,
      householdId: input.householdId,
      kind: "REWARD_EXPIRE",
      rail: "INTERNAL",
      amountMinor: valueMinor,
      totalMinor: 0,
      pointsDelta: -remaining,
      description: `Expired ${remaining} TudoPoints · ${lot.title}`,
      createdAt: now,
      metadata: { lotId: lot.id, points: remaining, valueMinor, sourceType: lot.sourceType },
      lines: [
        {
          account: "TUDO_POINTS_LIABILITY",
          direction: "DEBIT",
          amountMinor: valueMinor,
          memo: `Expired points · ${lot.title}`,
        },
        {
          account: "REWARD_EXPENSE",
          direction: "CREDIT",
          amountMinor: valueMinor,
          memo: `Expiry recovery · ${lot.title}`,
        },
      ],
    });

    await tx.rewardLot.update({
      where: { id: lot.id },
      data: { state: "EXPIRED", pointsRemaining: 0, expiredAt: now },
    });
    expiredPoints += remaining;
  }

  const matured = await tx.rewardLot.updateMany({
    where: {
      userId: input.userId,
      householdId: input.householdId,
      state: "PENDING",
      maturesAt: { lte: now },
      expiresAt: { gt: now },
    },
    data: { state: "SPENDABLE" },
  });

  return { expiredPoints, expiredLots: overdue.length, maturedLots: matured.count };
}

export async function getAvailableBillCredit(tx: DbTx, userId: string, householdId: string) {
  const aggregate = await tx.rewardRedemption.aggregate({
    where: { userId, householdId, remainingMinor: { gt: 0 } },
    _sum: { remainingMinor: true },
  });
  return aggregate._sum.remainingMinor ?? 0;
}

export async function getRewardSummary(
  tx: DbTx,
  input: { userId: string; householdId: string; now?: Date },
) {
  const now = input.now ?? new Date();
  const [lots, availableBillCreditMinor] = await Promise.all([
    tx.rewardLot.findMany({
      where: { userId: input.userId, householdId: input.householdId },
      orderBy: [{ earnedAt: "desc" }, { createdAt: "desc" }],
    }),
    getAvailableBillCredit(tx, input.userId, input.householdId),
  ]);

  let spendable = 0;
  let pending = 0;
  let expiredLifetime = 0;
  let lifetimeEarned = 0;
  let expiringSoon = 0;
  let nextMaturityAt: Date | null = null;
  const soonCutoff = addDays(now, 30).getTime();

  for (const lot of lots) {
    lifetimeEarned += lot.pointsOriginal;
    if (lot.state === "SPENDABLE") {
      spendable += lot.pointsRemaining;
      if (lot.pointsRemaining > 0 && lot.expiresAt.getTime() <= soonCutoff) expiringSoon += lot.pointsRemaining;
    } else if (lot.state === "PENDING") {
      pending += lot.pointsRemaining;
      if (lot.pointsRemaining > 0 && (!nextMaturityAt || lot.maturesAt < nextMaturityAt)) {
        nextMaturityAt = lot.maturesAt;
      }
    } else if (lot.state === "EXPIRED") {
      expiredLifetime += lot.pointsOriginal - lot.pointsUsed;
    }
  }

  const pendingLots = lots
    .filter((lot) => lot.state === "PENDING" && lot.pointsRemaining > 0)
    .sort((a, b) => a.maturesAt.getTime() - b.maturesAt.getTime());

  return {
    spendable,
    pending,
    expiredLifetime,
    lifetimeEarned,
    expiringSoon,
    billCreditMinor: availableBillCreditMinor,
    spendableValueMinor: spendable * POINT_VALUE_MINOR,
    pendingValueMinor: pending * POINT_VALUE_MINOR,
    expiredValueMinor: expiredLifetime * POINT_VALUE_MINOR,
    nextMaturityAt,
    nextMaturityPoints: pendingLots[0]?.pointsRemaining ?? 0,
    lots,
  };
}

export type RewardSummary = Awaited<ReturnType<typeof getRewardSummary>>;

export type RewardAllocation = {
  lotId: string;
  title: string;
  points: number;
};

/**
 * Converts SPENDABLE points into bill credit at KES 1 = 1 point, consuming
 * lots FIFO (soonest expiry first). Points liability becomes bill-credit
 * liability, so total member value is unchanged until the credit is applied.
 */
export async function redeemPoints(
  tx: DbTx,
  input: { userId: string; householdId: string; points: number; now?: Date },
) {
  const now = input.now ?? new Date();
  const points = Math.trunc(input.points);

  if (!Number.isFinite(points) || points < MIN_REDEMPTION_POINTS) {
    throw new AppError(
      "REDEMPTION_TOO_SMALL",
      `Redeem at least ${MIN_REDEMPTION_POINTS} TudoPoints at a time.`,
      400,
    );
  }

  await runRewardMaintenance(tx, { userId: input.userId, householdId: input.householdId, now });

  const spendableLots = await tx.rewardLot.findMany({
    where: {
      userId: input.userId,
      householdId: input.householdId,
      state: "SPENDABLE",
      pointsRemaining: { gt: 0 },
    },
    orderBy: [{ expiresAt: "asc" }, { earnedAt: "asc" }],
  });

  const available = spendableLots.reduce((sum, lot) => sum + lot.pointsRemaining, 0);
  if (available < points) {
    throw new AppError(
      "INSUFFICIENT_POINTS",
      `You have ${available} spendable TudoPoints right now.`,
      400,
      { available, requested: points },
    );
  }

  let remaining = points;
  const allocations: RewardAllocation[] = [];

  for (const lot of spendableLots) {
    if (remaining <= 0) break;
    const take = Math.min(lot.pointsRemaining, remaining);
    if (take <= 0) continue;

    await tx.rewardLot.update({
      where: { id: lot.id },
      data: {
        pointsRemaining: { decrement: take },
        pointsUsed: { increment: take },
      },
    });
    allocations.push({ lotId: lot.id, title: lot.title, points: take });
    remaining -= take;
  }

  if (remaining !== 0) {
    throw new AppError("REWARD_ALLOCATION_FAILED", "Could not allocate points across reward lots.", 409);
  }

  const valueMinor = points * POINT_VALUE_MINOR;

  const journal = await postJournal(tx, {
    userId: input.userId,
    householdId: input.householdId,
    kind: "REWARD_REDEEM",
    rail: "INTERNAL",
    amountMinor: valueMinor,
    totalMinor: 0,
    pointsDelta: -points,
    description: `Redeemed ${points} TudoPoints for ${valueMinor / 100} KES bill credit`,
    createdAt: now,
    metadata: { points, valueMinor, allocations },
    lines: [
      {
        account: "TUDO_POINTS_LIABILITY",
        direction: "DEBIT",
        amountMinor: valueMinor,
        memo: `Points redeemed · ${points} pts`,
      },
      {
        account: "BILL_CREDITS_LIABILITY",
        direction: "CREDIT",
        amountMinor: valueMinor,
        memo: "Bill credit issued to member",
      },
    ],
  });

  const redemption = await tx.rewardRedemption.create({
    data: {
      userId: input.userId,
      householdId: input.householdId,
      points,
      valueMinor,
      remainingMinor: valueMinor,
      status: "AVAILABLE",
      allocations: JSON.stringify(allocations),
      createdAt: now,
    },
  });

  return { redemption, journal, allocations };
}

/**
 * Applies available bill credit to a payment transaction, oldest credit first.
 * Returns the amount actually applied (must equal the amount quoted by caller).
 */
export async function consumeBillCredit(
  tx: DbTx,
  input: {
    userId: string;
    householdId: string;
    maxMinor: number;
    paymentTransactionId: string;
    now?: Date;
  },
) {
  const now = input.now ?? new Date();
  let remaining = Math.max(0, Math.trunc(input.maxMinor));
  if (remaining === 0) return 0;

  const credits = await tx.rewardRedemption.findMany({
    where: {
      userId: input.userId,
      householdId: input.householdId,
      status: "AVAILABLE",
      remainingMinor: { gt: 0 },
    },
    orderBy: { createdAt: "asc" },
  });

  let applied = 0;
  for (const credit of credits) {
    if (remaining <= 0) break;
    const take = Math.min(credit.remainingMinor, remaining);
    if (take <= 0) continue;

    const nextRemaining = credit.remainingMinor - take;
    await tx.rewardRedemption.update({
      where: { id: credit.id },
      data: {
        remainingMinor: nextRemaining,
        status: nextRemaining === 0 ? "APPLIED" : "AVAILABLE",
        appliedTransactionId: input.paymentTransactionId,
        ...(nextRemaining === 0 ? { appliedAt: now } : {}),
      },
    });
    applied += take;
    remaining -= take;
  }

  return applied;
}

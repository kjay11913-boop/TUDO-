import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import type { RewardEarnedDTO } from "@/lib/dto";
import { payRent, toPaymentReceipt } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { rentPaymentSchema } from "@/lib/validation";

const TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 };

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(rentPaymentSchema, await readJson(req));

    const result = await prisma.$transaction(
      (tx) =>
        payRent(tx, {
          userId: user.id,
          householdId: user.householdId,
          propertyId: body.propertyId,
          amountMinor: body.amountMinor,
          rail: body.rail,
          idempotencyKey: body.idempotencyKey,
        }),
      TX_OPTIONS,
    );

    const reward: RewardEarnedDTO | null = result.rewardLot
      ? {
          title: result.rewardLot.title,
          points: result.rewardLot.pointsOriginal,
          state: result.rewardLot.state,
          maturesAt: result.rewardLot.maturesAt.toISOString(),
          expiresAt: result.rewardLot.expiresAt.toISOString(),
          pointsValueMinor: result.rewardLot.pointsOriginal * 100,
          earnMultiplier: null,
          networkFeeMinor: 0,
          merchantPayoutMinor: 0,
          funder: result.rewardLot.funder,
        }
      : null;

    return NextResponse.json({
      ok: true,
      duplicate: result.duplicate,
      receipt: toPaymentReceipt(result.payment),
      quote: result.quote,
      reward,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import type { RewardEarnedDTO } from "@/lib/dto";
import { payMerchant, toPaymentReceipt } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { keQrPaymentSchema } from "@/lib/validation";

const TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 };

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(keQrPaymentSchema, await readJson(req));

    const result = await prisma.$transaction(
      (tx) =>
        payMerchant(tx, {
          userId: user.id,
          householdId: user.householdId,
          merchantId: body.merchantId,
          amountMinor: body.amountMinor,
          rail: body.rail,
          idempotencyKey: body.idempotencyKey,
        }),
      TX_OPTIONS,
    );

    let reward: RewardEarnedDTO | null = null;
    if (result.rewardLot && result.reward && result.merchant) {
      reward = {
        title: result.rewardLot.title,
        points: result.rewardLot.pointsOriginal,
        state: result.rewardLot.state,
        maturesAt: result.rewardLot.maturesAt.toISOString(),
        expiresAt: result.rewardLot.expiresAt.toISOString(),
        pointsValueMinor: result.reward.pointsValueMinor,
        earnMultiplier: result.merchant.earnMultiplier,
        networkFeeMinor: result.reward.networkFeeMinor,
        merchantPayoutMinor: result.reward.merchantPayoutMinor,
        funder: result.rewardLot.funder,
      };
    }

    return NextResponse.json({
      ok: true,
      duplicate: result.duplicate,
      receipt: toPaymentReceipt(result.payment),
      quote: null,
      reward,
      merchant: result.merchant
        ? {
            id: result.merchant.id,
            name: result.merchant.name,
            slug: result.merchant.slug,
            category: result.merchant.category,
            area: result.merchant.area,
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

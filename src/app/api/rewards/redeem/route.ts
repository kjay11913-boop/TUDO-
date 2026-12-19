import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { getRewardTotalsForUser } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { redeemPoints } from "@/lib/rewards";
import { redemptionSchema } from "@/lib/validation";

const TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 };

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(redemptionSchema, await readJson(req));

    const result = await prisma.$transaction(
      (tx) =>
        redeemPoints(tx, {
          userId: user.id,
          householdId: user.householdId,
          points: body.points,
        }),
      TX_OPTIONS,
    );

    const rewards = await getRewardTotalsForUser(user);

    return NextResponse.json({
      ok: true,
      redemption: {
        id: result.redemption.id,
        points: result.redemption.points,
        valueMinor: result.redemption.valueMinor,
        remainingMinor: result.redemption.remainingMinor,
        status: result.redemption.status,
        createdAt: result.redemption.createdAt.toISOString(),
      },
      allocations: result.allocations,
      rewards,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

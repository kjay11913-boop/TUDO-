import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { payUtility, toPaymentReceipt } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { utilityPaymentSchema } from "@/lib/validation";

const TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 };

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(utilityPaymentSchema, await readJson(req));

    const result = await prisma.$transaction(
      (tx) =>
        payUtility(tx, {
          userId: user.id,
          householdId: user.householdId,
          obligationId: body.obligationId,
          rail: body.rail,
          idempotencyKey: body.idempotencyKey,
        }),
      TX_OPTIONS,
    );

    return NextResponse.json({
      ok: true,
      duplicate: result.duplicate,
      receipt: toPaymentReceipt(result.payment),
      quote: result.quote,
      reward: null,
      obligation: result.obligation
        ? {
            id: result.obligation.id,
            status: result.obligation.status,
            paidAt: result.obligation.paidAt ? result.obligation.paidAt.toISOString() : null,
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

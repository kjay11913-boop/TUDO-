import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { calculateQuote } from "@/lib/rails";
import { prisma } from "@/lib/prisma";
import { getAvailableBillCredit, runRewardMaintenance } from "@/lib/rewards";
import { quoteRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(quoteRequestSchema, await readJson(req));

    const quote = await prisma.$transaction(async (tx) => {
      const now = new Date();
      await runRewardMaintenance(tx, {
        userId: user.id,
        householdId: user.householdId,
        now,
      });
      const billCreditMinor = await getAvailableBillCredit(tx, user.id, user.householdId);
      return calculateQuote({
        kind: body.kind,
        amountMinor: body.amountMinor,
        rail: body.rail,
        billCreditMinor,
      });
    });

    return NextResponse.json({ ok: true, quote });
  } catch (error) {
    return handleApiError(error);
  }
}

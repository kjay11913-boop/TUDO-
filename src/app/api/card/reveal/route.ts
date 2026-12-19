import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { deriveDemoCardDetails } from "@/lib/card";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const user = await requireApiUser();
    const card = await prisma.cardAccount.findUnique({ where: { userId: user.id } });
    if (!card) throw new AppError("CARD_NOT_FOUND", "No Tudo Card is attached to this account.", 404);
    if (card.frozen) {
      throw new AppError("CARD_FROZEN", "Unfreeze your Tudo Card before revealing its details.", 409);
    }

    const details = deriveDemoCardDetails(card);
    return NextResponse.json({ ok: true, ...details }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import type { CardAccount } from "@prisma/client";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { cardExpiryLabel } from "@/lib/card";
import type { CardDTO } from "@/lib/dto";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { cardUpdateSchema } from "@/lib/validation";

function toCardDto(card: CardAccount): CardDTO {
  return {
    last4: card.last4,
    brand: card.brand,
    product: card.product,
    expMonth: card.expMonth,
    expYear: card.expYear,
    expiry: cardExpiryLabel(card.expMonth, card.expYear),
    frozen: card.frozen,
    status: card.status,
  };
}

export async function GET() {
  try {
    const user = await requireApiUser();
    const card = await prisma.cardAccount.findUnique({ where: { userId: user.id } });
    if (!card) throw new AppError("CARD_NOT_FOUND", "No Tudo Card is attached to this account.", 404);
    return NextResponse.json({ ok: true, card: toCardDto(card) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(cardUpdateSchema, await readJson(req));

    const existing = await prisma.cardAccount.findUnique({ where: { userId: user.id } });
    if (!existing) throw new AppError("CARD_NOT_FOUND", "No Tudo Card is attached to this account.", 404);

    const card = await prisma.cardAccount.update({
      where: { userId: user.id },
      data: {
        frozen: body.frozen,
        status: body.frozen ? "FROZEN" : "ACTIVE",
      },
    });

    return NextResponse.json({ ok: true, card: toCardDto(card) });
  } catch (error) {
    return handleApiError(error);
  }
}

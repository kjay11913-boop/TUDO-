import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { waitlistSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = parseWithSchema(waitlistSchema, await readJson(req));
    const area = body.area.trim() || null;

    const entry = await prisma.waitlistEntry.upsert({
      where: { email: body.email },
      update: { name: body.name, role: body.role, area },
      create: { name: body.name, email: body.email, role: body.role, area },
    });

    return NextResponse.json({
      ok: true,
      message:
        body.role === "MERCHANT"
          ? "You're on the list. We'll reach out when merchant onboarding opens in your area."
          : body.role === "LANDLORD"
            ? "You're on the list. We'll be in touch as rent rails open in your area."
            : "You're on the list. We'll let you know as soon as Tudo opens in your area.",
      entry: { id: entry.id, name: entry.name, role: entry.role, area: entry.area },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

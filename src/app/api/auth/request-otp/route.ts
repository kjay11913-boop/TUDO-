import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { DEMO_OTP, OTP_TTL_MS, otpStore } from "@/lib/otp";
import { prettyPhone, normalizeKenyanPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { requestOtpSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = parseWithSchema(requestOtpSchema, await readJson(req));
    const phone = normalizeKenyanPhone(body.phone);
    if (!phone) {
      throw new AppError("INVALID_PHONE", "Enter a valid Kenyan mobile number, e.g. 0712 345 678.", 422);
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      throw new AppError(
        "ACCOUNT_NOT_FOUND",
        "No Tudo household uses that number yet. In this demo, use 0712 345 678.",
        404,
      );
    }

    otpStore.set(phone, { code: DEMO_OTP, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
    const demoMode = process.env.DEMO_MODE === "true";

    return NextResponse.json({
      ok: true,
      phone: prettyPhone(phone),
      expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
      demoMode,
      ...(demoMode ? { demoCode: DEMO_OTP } : {}),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { setSessionCookie } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { OTP_MAX_ATTEMPTS, otpStore } from "@/lib/otp";
import { prettyPhone, normalizeKenyanPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { verifyOtpSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = parseWithSchema(verifyOtpSchema, await readJson(req));
    const phone = normalizeKenyanPhone(body.phone);
    if (!phone) {
      throw new AppError("INVALID_PHONE", "Enter a valid Kenyan mobile number.", 422);
    }

    const challenge = otpStore.get(phone);
    if (!challenge || challenge.expiresAt <= Date.now()) {
      otpStore.delete(phone);
      throw new AppError("OTP_EXPIRED", "That code has expired. Request a new one.", 400);
    }

    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      otpStore.delete(phone);
      throw new AppError("OTP_LOCKED", "Too many incorrect attempts. Request a new code.", 429);
    }

    if (challenge.code !== body.code) {
      challenge.attempts += 1;
      const remaining = OTP_MAX_ATTEMPTS - challenge.attempts;
      if (remaining <= 0) {
        otpStore.delete(phone);
        throw new AppError("OTP_LOCKED", "Too many incorrect attempts. Request a new code.", 429);
      }
      throw new AppError(
        "INVALID_OTP",
        `That code isn't right. ${remaining} attempt${remaining === 1 ? "" : "s"} left.`,
        400,
        { attemptsRemaining: remaining },
      );
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      throw new AppError("ACCOUNT_NOT_FOUND", "We couldn't find that household.", 404);
    }

    otpStore.delete(phone);
    await setSessionCookie(user.id);

    return NextResponse.json({
      ok: true,
      redirect: "/app",
      user: { id: user.id, name: user.name, phone: prettyPhone(user.phone) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

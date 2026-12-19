import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearSessionCookie();
    return NextResponse.json({ ok: true, redirect: "/" });
  } catch (error) {
    return handleApiError(error);
  }
}

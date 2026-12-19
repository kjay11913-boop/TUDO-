import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      service: "tudo-mvp",
      database: "up",
      time: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[tudo-health] database check failed", error);
    return NextResponse.json(
      { ok: false, service: "tudo-mvp", database: "down", time: new Date().toISOString() },
      { status: 503 },
    );
  }
}

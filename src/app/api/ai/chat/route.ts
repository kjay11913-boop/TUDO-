import { NextResponse } from "next/server";
import { handleApiError, parseWithSchema, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { replyAsHelper } from "@/lib/data";
import { aiChatSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const user = await requireApiUser();
    const body = parseWithSchema(aiChatSchema, await readJson(req));
    const result = await replyAsHelper(user, body.message);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "./errors";

export function apiError(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}

export async function readJson(req: Request): Promise<unknown | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export function zodIssues(error: z.ZodError): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "body",
    message: issue.message,
  }));
}

/** Validates an API body and throws a consistent AppError with field issues. */
export function parseWithSchema<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issues = zodIssues(parsed.error);
    throw new AppError(
      "VALIDATION_ERROR",
      issues[0]?.message ?? "Please check the form and try again.",
      422,
      { issues },
    );
  }
  return parsed.data;
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return apiError(error.code, error.message, error.status, error.details);
  }
  console.error("[tudo-api] unexpected error", error);
  return apiError("INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
}

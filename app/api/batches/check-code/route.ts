import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequiredSession, ok, badRequest, serverError } from "@/lib/api";

// GET /api/batches/check-code?code=HIT-2026-001
export async function GET(request: NextRequest) {
  const { error } = await getRequiredSession();
  if (error) return error;

  const code = request.nextUrl.searchParams.get("code")?.trim();
  if (!code) return badRequest("code is required");

  try {
    const existing = await prisma.batch.findUnique({ where: { batch_code: code } });
    return ok({ available: !existing });
  } catch {
    return serverError();
  }
}

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRequiredSession,
  requireAdmin,
  writeAuditLog,
  diffFields,
  ok,
  notFound,
  badRequest,
  serverError,
} from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// GET /api/batches/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const batch = await prisma.batch.findUnique({
      where: { id },
      include: {
        course: { include: { signatories: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        certificates: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!batch) return notFound("Batch not found");
    return ok(batch);
  } catch {
    return serverError();
  }
}

// PATCH /api/batches/[id]
export async function PATCH(request: NextRequest, { params }: Params) {
  const { session, error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.batch.findUnique({ where: { id } });
    if (!existing) return notFound("Batch not found");

    const body = await request.json();
    const { batch_code, start_date, end_date, courseId } = body;

    const incoming = {
      ...(batch_code && { batch_code }),
      ...(start_date && { start_date: new Date(start_date) }),
      ...(end_date && { end_date: new Date(end_date) }),
      ...(courseId && { courseId }),
    };

    const batch = await prisma.batch.update({ where: { id }, data: incoming });

    const diff = diffFields(existing, incoming, {
      batch_code: "batch code",
      start_date: "start date",
      end_date: "end date",
      courseId: "course",
    });

    await writeAuditLog({
      action: "UPDATE_BATCH",
      description: `Updated batch "${existing.batch_code}": ${diff}`,
      actorEmail: session!.user.email,
    });

    return ok(batch);
  } catch {
    return serverError();
  }
}

// DELETE /api/batches/[id]  — admin only
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.batch.findUnique({ where: { id } });
    if (!existing) return notFound("Batch not found");

    await prisma.batch.delete({ where: { id } });

    await writeAuditLog({
      action: "DELETE_BATCH",
      description: `Deleted batch "${existing.batch_code}"`,
      actorEmail: session!.user.email,
    });

    return ok({ message: "Batch deleted" });
  } catch {
    return serverError();
  }
}

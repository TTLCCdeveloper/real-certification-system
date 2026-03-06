import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireAdmin,
  writeAuditLog,
  ok,
  notFound,
  badRequest,
  serverError,
} from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/modules/[id]
// Body: { title?: string; order?: number }
export async function PATCH(request: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.module.findUnique({
      where: { id },
      include: { course: { select: { name: true } } },
    });
    if (!existing) return notFound("Module not found");

    const body = await request.json();
    const { title, order } = body;

    if (title !== undefined && !title?.trim()) return badRequest("title cannot be empty");

    const updated = await prisma.module.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(order !== undefined && { order: Number(order) }),
      },
    });

    await writeAuditLog({
      action: "UPDATE_MODULE",
      description: `Updated module "${existing.title}" in course "${existing.course.name}"`,
      actorEmail: session!.user.email,
    });

    return ok(updated);
  } catch {
    return serverError();
  }
}

// DELETE /api/modules/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.module.findUnique({
      where: { id },
      include: { course: { select: { name: true } } },
    });
    if (!existing) return notFound("Module not found");

    await prisma.module.delete({ where: { id } });

    await writeAuditLog({
      action: "DELETE_MODULE",
      description: `Deleted module "${existing.title}" from course "${existing.course.name}"`,
      actorEmail: session!.user.email,
    });

    return ok({ success: true });
  } catch {
    return serverError();
  }
}

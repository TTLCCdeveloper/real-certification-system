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

// GET /api/courses/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        signatories: true,
        batches: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!course) return notFound("Course not found");
    return ok(course);
  } catch {
    return serverError();
  }
}

// PATCH /api/courses/[id]
export async function PATCH(request: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const body = await request.json();
    const { name, school_of_origin, instructor } = body;

    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) return notFound("Course not found");

    const incoming = {
      ...(name && { name }),
      ...(school_of_origin && { school_of_origin }),
      ...(instructor && { instructor }),
    };

    const course = await prisma.course.update({ where: { id }, data: incoming });

    const diff = diffFields(existing, incoming, {
      school_of_origin: "school of origin",
    });

    await writeAuditLog({
      action: "UPDATE_COURSE",
      description: `Updated course "${existing.name}": ${diff}`,
      actorEmail: session!.user.email,
    });

    return ok(course);
  } catch {
    return serverError();
  }
}

// DELETE /api/courses/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) return notFound("Course not found");

    await prisma.course.delete({ where: { id } });

    await writeAuditLog({
      action: "DELETE_COURSE",
      description: `Deleted course "${existing.name}"`,
      actorEmail: session!.user.email,
    });

    return ok({ message: "Course deleted" });
  } catch {
    return serverError();
  }
}

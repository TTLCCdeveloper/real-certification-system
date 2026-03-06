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
        modules: { orderBy: { order: "asc" } },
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
    const { name, school_of_origin, instructor, cert_type, show_score } = body;

    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) return notFound("Course not found");

    if (cert_type && cert_type !== "TRAINING_CERTIFICATE" && cert_type !== "CERTIFICATE_OF_ATTENDANCE") {
      return badRequest("cert_type must be TRAINING_CERTIFICATE or CERTIFICATE_OF_ATTENDANCE");
    }

    const incoming = {
      ...(name && { name }),
      ...(school_of_origin && { school_of_origin }),
      ...(instructor && { instructor }),
      ...(cert_type !== undefined && { cert_type }),
      ...(show_score !== undefined && { show_score: Boolean(show_score) }),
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

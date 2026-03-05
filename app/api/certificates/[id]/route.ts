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

// GET /api/certificates/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        batch: {
          include: {
            course: { include: { signatories: true } },
          },
        },
        createdBy: { select: { id: true, name: true, email: true } },
        updatedBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!certificate) return notFound("Certificate not found");
    return ok(certificate);
  } catch {
    return serverError();
  }
}

// PATCH /api/certificates/[id]
// updatedById always taken from session — not from request body
export async function PATCH(request: NextRequest, { params }: Params) {
  const { session, error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.certificate.findUnique({ where: { id } });
    if (!existing) return notFound("Certificate not found");

    const body = await request.json();
    const { first_names, last_name, national_id, mark, decision } = body;

    if (decision && decision !== "PASS" && decision !== "FAIL") {
      return badRequest("decision must be PASS or FAIL");
    }

    const incoming = {
      ...(first_names && { first_names }),
      ...(last_name && { last_name }),
      ...(national_id !== undefined && { national_id }),
      ...(mark !== undefined && { mark: Number(mark) }),
      ...(decision !== undefined && { decision: decision ?? null }),
    };

    const certificate = await prisma.certificate.update({
      where: { id },
      data: { ...incoming, updatedById: session!.user.id },
    });

    const diff = diffFields(existing, incoming, {
      first_names: "first names",
      last_name: "last name",
      national_id: "national ID",
    });

    await writeAuditLog({
      action: "UPDATE_CERTIFICATE",
      description: `Updated certificate "${existing.certificate_code}" for ${existing.first_names} ${existing.last_name}: ${diff}`,
      actorEmail: session!.user.email,
    });

    return ok(certificate);
  } catch {
    return serverError();
  }
}

// DELETE /api/certificates/[id]  — admin only
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.certificate.findUnique({ where: { id } });
    if (!existing) return notFound("Certificate not found");

    await prisma.certificate.delete({ where: { id } });

    await writeAuditLog({
      action: "DELETE_CERTIFICATE",
      description: `Deleted certificate "${existing.certificate_code}" for ${existing.first_names} ${existing.last_name}`,
      actorEmail: session!.user.email,
    });

    return ok({ message: "Certificate deleted" });
  } catch {
    return serverError();
  }
}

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

// PATCH /api/signatories/[id]
export async function PATCH(request: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.signatory.findUnique({ where: { id } });
    if (!existing) return notFound("Signatory not found");

    const body = await request.json();
    const { name, title, type } = body;

    if (type && type !== "COURSE" && type !== "INSTITUTIONAL") {
      return badRequest("type must be COURSE or INSTITUTIONAL");
    }

    const incoming = {
      ...(name && { name }),
      ...(title && { title }),
      ...(type && { type }),
    };

    const signatory = await prisma.signatory.update({ where: { id }, data: incoming });

    const diff = diffFields(existing, incoming);

    await writeAuditLog({
      action: "UPDATE_SIGNATORY",
      description: `Updated signatory "${existing.name}": ${diff}`,
      actorEmail: session!.user.email,
    });

    return ok(signatory);
  } catch {
    return serverError();
  }
}

// DELETE /api/signatories/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const existing = await prisma.signatory.findUnique({ where: { id } });
    if (!existing) return notFound("Signatory not found");

    await prisma.signatory.delete({ where: { id } });

    await writeAuditLog({
      action: "DELETE_SIGNATORY",
      description: `Deleted signatory "${existing.name}"`,
      actorEmail: session!.user.email,
    });

    return ok({ message: "Signatory deleted" });
  } catch {
    return serverError();
  }
}

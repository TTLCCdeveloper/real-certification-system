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

// PATCH /api/members/[id] — update role
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const body = await request.json();
    const role = body.role === "admin" ? "admin" : "member";

    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing) return notFound("Member not found");

    // Prevent demoting yourself
    if (existing.email === session!.user.email && role !== "admin") {
      return badRequest("You cannot remove your own admin role");
    }

    const member = await prisma.member.update({
      where: { id },
      data: { role },
    });

    await writeAuditLog({
      action: "member.update",
      description: `Changed role of ${existing.email} from "${existing.role}" to "${role}"`,
      actorEmail: session!.user.email,
    });

    return ok(member);
  } catch {
    return serverError();
  }
}

// DELETE /api/members/[id] — remove a member
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;

    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing) return notFound("Member not found");

    // Prevent removing yourself
    if (existing.email === session!.user.email) {
      return badRequest("You cannot remove yourself");
    }

    await prisma.member.delete({ where: { id } });

    await writeAuditLog({
      action: "member.delete",
      description: `Removed member ${existing.email} (was "${existing.role}")`,
      actorEmail: session!.user.email,
    });

    return ok({ success: true });
  } catch {
    return serverError();
  }
}

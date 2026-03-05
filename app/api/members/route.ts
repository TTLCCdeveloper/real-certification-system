import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireAdmin,
  writeAuditLog,
  ok,
  created,
  badRequest,
  serverError,
} from "@/lib/api";

// GET /api/members — list all members, joined with user table for sign-in status
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const members = await prisma.member.findMany({
      orderBy: { createdAt: "asc" },
    });

    // Get all signed-in users so we can cross-reference
    const signedInEmails = new Set(
      (await prisma.user.findMany({ select: { email: true } })).map(
        (u) => u.email
      )
    );

    const data = members.map((m) => ({
      ...m,
      hasSignedIn: signedInEmails.has(m.email),
    }));

    return ok(data);
  } catch {
    return serverError();
  }
}

// POST /api/members — add a new member (admin only)
export async function POST(request: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const email = (body.email ?? "").trim().toLowerCase();
    const role = body.role === "admin" ? "admin" : "member";

    if (!email) return badRequest("Email is required");

    const existing = await prisma.member.findUnique({ where: { email } });
    if (existing) return badRequest("This email is already a member");

    const member = await prisma.member.create({
      data: { email, role },
    });

    await writeAuditLog({
      action: "member.create",
      description: `Added member ${email} with role "${role}"`,
      actorEmail: session!.user.email,
    });

    return created({ ...member, hasSignedIn: false });
  } catch {
    return serverError();
  }
}

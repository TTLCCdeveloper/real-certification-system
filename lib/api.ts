import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ─── Session ──────────────────────────────────────────────────────────────────

/**
 * Gets the current session or returns a 401 response.
 * Usage: const { session, error } = await getRequiredSession();
 *        if (error) return error;
 */
export async function getRequiredSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, error: null };
}

/**
 * Checks session AND that the user is an admin member.
 * Returns 401 if not authenticated, 403 if not admin.
 */
export async function requireAdmin() {
  const { session, error } = await getRequiredSession();
  if (error) return { session: null, error };

  const member = await prisma.member.findUnique({
    where: { email: session.user.email },
  });

  if (!member || member.role !== "admin") {
    return {
      session: null,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { session, error: null };
}

// ─── Audit Logging ────────────────────────────────────────────────────────────

export async function writeAuditLog({
  action,
  description,
  actorEmail,
}: {
  action: string;
  description: string;
  actorEmail: string;
}) {
  await prisma.audit_log.create({
    data: { action, description, actor: actorEmail },
  });
}

// ─── Response Helpers ─────────────────────────────────────────────────────────

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function created(data: unknown) {
  return NextResponse.json(data, { status: 201 });
}

export function notFound(message = "Not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function badRequest(message = "Bad request") {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function serverError(message = "Internal server error") {
  return NextResponse.json({ error: message }, { status: 500 });
}

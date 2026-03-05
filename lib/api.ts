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

// ─── Diff Helper ─────────────────────────────────────────────────────────────

/**
 * Compares before/after objects and returns a human-readable list of changes.
 * e.g. ["name: 'Python Basics' → 'Advanced Python'", "instructor: 'Dr. A' → 'Dr. B'"]
 */
export function diffFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
  labelMap?: Partial<Record<keyof T, string>>
): string {
  const changes: string[] = [];

  for (const key of Object.keys(after) as (keyof T)[]) {
    const incoming = after[key];
    if (incoming === undefined) continue;

    const prev = before[key];
    const label = (labelMap?.[key] as string) ?? String(key).replace(/_/g, " ");

    // Format dates nicely
    const fmt = (v: unknown) => {
      if (v instanceof Date) return v.toISOString().split("T")[0];
      if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v))
        return v.split("T")[0];
      return String(v ?? "—");
    };

    if (fmt(prev) !== fmt(incoming)) {
      changes.push(`${label}: "${fmt(prev)}" → "${fmt(incoming)}"`);
    }
  }

  return changes.length ? changes.join(", ") : "no changes";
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

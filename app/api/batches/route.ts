import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRequiredSession,
  requireAdmin,
  writeAuditLog,
  ok,
  created,
  badRequest,
  serverError,
} from "@/lib/api";

// GET /api/batches
export async function GET() {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const batches = await prisma.batch.findMany({
      include: {
        course: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        _count: { select: { certificates: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(batches);
  } catch {
    return serverError();
  }
}

// POST /api/batches
export async function POST(request: NextRequest) {
  // createdById is always taken from the session — never from the request body
  const { session, error } = await getRequiredSession();
  if (error) return error;

  try {
    const body = await request.json();
    const { batch_code, start_date, end_date, courseId } = body;

    if (!batch_code || !start_date || !end_date || !courseId) {
      return badRequest("batch_code, start_date, end_date and courseId are required");
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) return badRequest("Course not found");

    const existing = await prisma.batch.findUnique({ where: { batch_code } });
    if (existing) return badRequest(`Batch code "${batch_code}" is already in use`);

    const batch = await prisma.batch.create({
      data: {
        batch_code,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        courseId,
        createdById: session!.user.id, // always from session
      },
      include: {
        course: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    await writeAuditLog({
      action: "CREATE_BATCH",
      description: `Created batch "${batch_code}" for course "${course.name}"`,
      actorEmail: session!.user.email,
    });

    return created(batch);
  } catch {
    return serverError();
  }
}

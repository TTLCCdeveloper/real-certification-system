import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRequiredSession,
  requireAdmin,
  writeAuditLog,
  ok,
  created,
  notFound,
  badRequest,
  serverError,
} from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// GET /api/courses/[id]/modules
export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) return notFound("Course not found");

    const modules = await prisma.module.findMany({
      where: { courseId: id },
      orderBy: { order: "asc" },
    });
    return ok(modules);
  } catch {
    return serverError();
  }
}

// POST /api/courses/[id]/modules
// Body: { title: string }  — order is auto-assigned as max+1
export async function POST(request: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) return notFound("Course not found");

    const body = await request.json();
    const { title } = body;
    if (!title?.trim()) return badRequest("title is required");

    // Auto-assign order as last position
    const last = await prisma.module.findFirst({
      where: { courseId: id },
      orderBy: { order: "desc" },
    });
    const order = (last?.order ?? 0) + 1;

    const module = await prisma.module.create({
      data: { title: title.trim(), order, courseId: id },
    });

    await writeAuditLog({
      action: "CREATE_MODULE",
      description: `Added module "${title.trim()}" to course "${course.name}"`,
      actorEmail: session!.user.email,
    });

    return created(module);
  } catch {
    return serverError();
  }
}

// PUT /api/courses/[id]/modules — full reorder
// Body: { ids: string[] }  — ordered array of module ids
export async function PUT(request: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) return notFound("Course not found");

    const body = await request.json();
    const { ids } = body as { ids: string[] };
    if (!Array.isArray(ids) || ids.length === 0) return badRequest("ids array is required");

    await prisma.$transaction(
      ids.map((moduleId, index) =>
        prisma.module.update({
          where: { id: moduleId },
          data: { order: index + 1 },
        })
      )
    );

    await writeAuditLog({
      action: "REORDER_MODULES",
      description: `Reordered modules for course "${course.name}"`,
      actorEmail: session!.user.email,
    });

    const modules = await prisma.module.findMany({
      where: { courseId: id },
      orderBy: { order: "asc" },
    });
    return ok(modules);
  } catch {
    return serverError();
  }
}

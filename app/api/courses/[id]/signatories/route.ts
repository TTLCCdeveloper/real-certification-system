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

// GET /api/courses/[id]/signatories
export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) return notFound("Course not found");

    const signatories = await prisma.signatory.findMany({
      where: { courseId: id },
    });
    return ok(signatories);
  } catch {
    return serverError();
  }
}

// POST /api/courses/[id]/signatories
export async function POST(request: NextRequest, { params }: Params) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) return notFound("Course not found");

    const body = await request.json();
    const { name, title, type } = body;

    if (!name || !title || !type) {
      return badRequest("name, title and type (COURSE | INSTITUTIONAL) are required");
    }

    if (type !== "COURSE" && type !== "INSTITUTIONAL") {
      return badRequest("type must be COURSE or INSTITUTIONAL");
    }

    const signatory = await prisma.signatory.create({
      data: { name, title, type, courseId: id },
    });

    await writeAuditLog({
      action: "CREATE_SIGNATORY",
      description: `Added ${type} signatory "${name}" to course "${course.name}"`,
      actorEmail: session!.user.email,
    });

    return created(signatory);
  } catch {
    return serverError();
  }
}

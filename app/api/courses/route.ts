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

// GET /api/courses
export async function GET() {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const courses = await prisma.course.findMany({
      include: { signatories: true, _count: { select: { batches: true } } },
      orderBy: { createdAt: "desc" },
    });
    return ok(courses);
  } catch {
    return serverError();
  }
}

// POST /api/courses
export async function POST(request: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const { name, school_of_origin, instructor } = body;

    if (!name || !school_of_origin || !instructor) {
      return badRequest("name, school_of_origin and instructor are required");
    }

    const course = await prisma.course.create({
      data: {
        name,
        school_of_origin,
        instructor,
        signatories: {
          create: [
            {
              title: `Dean, ${school_of_origin}`,
              type: "COURSE",
            },
            {
              title: "Director, Technology Transfer, Licensing and Commercialization Center",
              type: "INSTITUTIONAL",
            },
          ],
        },
      },
      include: { signatories: true },
    });

    await writeAuditLog({
      action: "CREATE_COURSE",
      description: `Created course "${name}"`,
      actorEmail: session!.user.email,
    });

    return created(course);
  } catch {
    return serverError();
  }
}

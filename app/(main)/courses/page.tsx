import { prisma } from "@/lib/prisma";
import { CoursesPanel, type CourseRow } from "@/components/courses/courses-panel";
import { GraduationCap } from "lucide-react";

export const metadata = { title: "Courses — TTLCC" };

export default async function CoursesPage() {
  const courses = await prisma.course.findMany({
    include: {
      signatories: true,
      modules: { orderBy: { order: "asc" } },
      _count: { select: { batches: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const rows: CourseRow[] = courses.map((c) => ({
    id: c.id,
    name: c.name,
    school_of_origin: c.school_of_origin,
    instructor: c.instructor,
    cert_type: c.cert_type as "TRAINING_CERTIFICATE" | "CERTIFICATE_OF_ATTENDANCE",
    show_score: c.show_score,
    createdAt: c.createdAt.toISOString(),
    signatories: c.signatories.map((s) => ({
      id: s.id,
      title: s.title,
      type: s.type as "COURSE" | "INSTITUTIONAL",
      courseId: s.courseId,
    })),
    modules: c.modules.map((m) => ({
      id: m.id,
      title: m.title,
      order: m.order,
      courseId: m.courseId,
    })),
    _count: { batches: c._count.batches },
  }));

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
          <GraduationCap className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold leading-tight">Courses</h1>
          <p className="text-sm text-muted-foreground">
            Manage courses and their signatories
          </p>
        </div>
      </div>

      <CoursesPanel initialCourses={rows} />
    </div>
  );
}

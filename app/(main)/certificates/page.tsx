import { prisma } from "@/lib/prisma";
import { Award } from "lucide-react";
import { BatchesPanel, type BatchRow, type BatchCourse } from "@/components/certificates/batches-panel";

export const metadata = { title: "Certificates — TTLCC" };

export default async function CertificatesPage() {
  const [batches, courses] = await Promise.all([
    prisma.batch.findMany({
      include: {
        course: {
          select: { id: true, name: true, school_of_origin: true, instructor: true },
        },
        _count: { select: { certificates: true } },
      },
      orderBy: { start_date: "desc" },
    }),
    prisma.course.findMany({
      select: { id: true, name: true, school_of_origin: true, instructor: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const batchRows: BatchRow[] = batches.map((b) => ({
    id: b.id,
    batch_code: b.batch_code,
    start_date: b.start_date.toISOString(),
    end_date: b.end_date.toISOString(),
    createdAt: b.createdAt.toISOString(),
    courseId: b.courseId,
    course: b.course as BatchCourse,
    _count: { certificates: b._count.certificates },
  }));

  const courseRows: BatchCourse[] = courses.map((c) => ({
    id: c.id,
    name: c.name,
    school_of_origin: c.school_of_origin,
    instructor: c.instructor,
  }));

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
          <Award className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold leading-tight">Certificates</h1>
          <p className="text-sm text-muted-foreground">
            Browse training batches and manage certificates
          </p>
        </div>
      </div>

      <BatchesPanel initialBatches={batchRows} courses={courseRows} />
    </div>
  );
}

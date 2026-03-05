import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { CertificatesPanel, type BatchDetail, type CertificateRow } from "@/components/certificates/certificates-panel";

type Props = { params: Promise<{ batchId: string }> };

export async function generateMetadata({ params }: Props) {
  const { batchId } = await params;
  const batch = await prisma.batch.findUnique({
    where: { id: batchId },
    select: { batch_code: true },
  });
  return { title: batch ? `${batch.batch_code} — TTLCC` : "Batch — TTLCC" };
}

export default async function BatchCertificatesPage({ params }: Props) {
  const { batchId } = await params;

  const batch = await prisma.batch.findUnique({
    where: { id: batchId },
    include: {
      course: {
        include: { signatories: true },
      },
      certificates: {
        orderBy: { certificate_code: "asc" },
      },
      _count: { select: { certificates: true } },
    },
  });

  if (!batch) notFound();

  const batchDetail: BatchDetail = {
    id: batch.id,
    batch_code: batch.batch_code,
    start_date: batch.start_date.toISOString(),
    end_date: batch.end_date.toISOString(),
    course: {
      id: batch.course.id,
      name: batch.course.name,
      school_of_origin: batch.course.school_of_origin,
      instructor: batch.course.instructor,
      signatories: batch.course.signatories.map((s) => ({
        id: s.id,
        title: s.title,
        type: s.type as "COURSE" | "INSTITUTIONAL",
      })),
    },
  };

  const certificates: CertificateRow[] = batch.certificates.map((c) => ({
    id: c.id,
    certificate_code: c.certificate_code,
    first_names: c.first_names,
    last_name: c.last_name,
    national_id: c.national_id ?? null,
    mark: c.mark,
    decision: (c.decision as "PASS" | "FAIL" | null) ?? null,
    createdAt: c.createdAt.toISOString(),
  }));

  return <CertificatesPanel batch={batchDetail} initialCertificates={certificates} />;
}

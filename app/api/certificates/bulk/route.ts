import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateCertificateCodes } from "@/lib/certificate-code";
import {
  getRequiredSession,
  writeAuditLog,
  created,
  badRequest,
  serverError,
} from "@/lib/api";

export type BulkCertificateRow = {
  first_names: string;
  last_name: string;
  national_id?: string;
  mark: number;
  decision?: "PASS" | "FAIL";
};

// POST /api/certificates/bulk
// Body: { batchId: string; requireNationalId: boolean; requireDecision: boolean; rows: BulkCertificateRow[] }
export async function POST(request: NextRequest) {
  const { session, error } = await getRequiredSession();
  if (error) return error;

  try {
    const body = await request.json();
    const { batchId, rows } = body as {
      batchId: string;
      rows: BulkCertificateRow[];
    };

    if (!batchId || !Array.isArray(rows) || rows.length === 0) {
      return badRequest("batchId and a non-empty rows array are required");
    }

    const batch = await prisma.batch.findUnique({ where: { id: batchId } });
    if (!batch) return badRequest("Batch not found");

    // Validate rows
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.first_names?.trim() || !r.last_name?.trim()) {
        return badRequest(`Row ${i + 1}: first_names and last_name are required`);
      }
      if (r.mark === undefined || r.mark === null || isNaN(Number(r.mark))) {
        return badRequest(`Row ${i + 1}: mark is required and must be a number`);
      }
      if (r.decision && r.decision !== "PASS" && r.decision !== "FAIL") {
        return badRequest(`Row ${i + 1}: decision must be PASS or FAIL`);
      }
    }

    const certificates = await prisma.$transaction(async (tx) => {
      const certificateCodes = await generateCertificateCodes(tx, rows.length);
      const createdCertificates = [];

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const certificate = await tx.certificate.create({
          data: {
            first_names: r.first_names.trim(),
            last_name: r.last_name.trim(),
            national_id: r.national_id?.trim() || null,
            mark: Number(r.mark),
            decision: r.decision ?? null,
            certificate_code: certificateCodes[i],
            batchId,
            createdById: session!.user.id,
            updatedById: session!.user.id,
          },
        });
        createdCertificates.push(certificate);
      }

      return createdCertificates;
    });

    await writeAuditLog({
      action: "CREATE_CERTIFICATE",
      description: `Bulk-issued ${certificates.length} certificate(s) for batch "${batch.batch_code}"`,
      actorEmail: session!.user.email,
    });

    return created(certificates);
  } catch {
    return serverError();
  }
}

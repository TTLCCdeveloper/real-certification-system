import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRequiredSession,
  writeAuditLog,
  ok,
  created,
  badRequest,
  serverError,
} from "@/lib/api";

// GET /api/certificates
export async function GET() {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const certificates = await prisma.certificate.findMany({
      include: {
        batch: { select: { id: true, batch_code: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        updatedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(certificates);
  } catch {
    return serverError();
  }
}

// POST /api/certificates
export async function POST(request: NextRequest) {
  // createdById always comes from session — never the request body
  const { session, error } = await getRequiredSession();
  if (error) return error;

  try {
    const body = await request.json();
    const { first_names, last_name, national_id, mark, decision, batchId } = body;

    if (!first_names || !last_name || mark === undefined || !batchId) {
      return badRequest("first_names, last_name, mark and batchId are required");
    }

    if (decision && decision !== "PASS" && decision !== "FAIL") {
      return badRequest("decision must be PASS or FAIL");
    }

    const batch = await prisma.batch.findUnique({ where: { id: batchId } });
    if (!batch) return badRequest("Batch not found");

    // Auto-generate certificate_code: {batch_code}/{3-digit sequence}
    const count = await prisma.certificate.count({ where: { batchId } });
    const certificate_code = `${batch.batch_code}/${String(count + 1).padStart(3, "0")}`;

    const certificate = await prisma.certificate.create({
      data: {
        first_names,
        last_name,
        national_id: national_id ?? null,
        mark: Number(mark),
        decision: decision ?? null,
        certificate_code,
        batchId,
        createdById: session!.user.id, // always from session
        updatedById: session!.user.id,
      },
      include: {
        batch: { select: { id: true, batch_code: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    await writeAuditLog({
      action: "CREATE_CERTIFICATE",
      description: `Issued certificate "${certificate_code}" to ${first_names} ${last_name}`,
      actorEmail: session!.user.email,
    });

    return created(certificate);
  } catch {
    return serverError();
  }
}

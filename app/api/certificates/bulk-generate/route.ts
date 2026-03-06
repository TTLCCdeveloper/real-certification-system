import { NextRequest } from "next/server";
import JSZip from "jszip";
import { prisma } from "@/lib/prisma";
import {
  getRequiredSession,
  badRequest,
  notFound,
  serverError,
} from "@/lib/api";
import {
  fetchCertificateWithRelations,
  renderCertificatePdf,
  certFilename,
} from "@/lib/pdf";

/**
 * POST /api/certificates/bulk-generate
 *
 * Body: { batchId: string }
 *
 * Generates a PDF for every certificate in the given batch and returns
 * a single ZIP file containing all PDFs.
 *
 * Alternatively, pass { certificateIds: string[] } to generate a subset.
 */
export async function POST(request: NextRequest) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const body = await request.json() as {
      batchId?: string;
      certificateIds?: string[];
    };

    const { batchId, certificateIds } = body;

    if (!batchId && (!Array.isArray(certificateIds) || certificateIds.length === 0)) {
      return badRequest("Provide either batchId or a non-empty certificateIds array");
    }

    // ── Resolve the list of certificate IDs to generate ──
    let ids: string[];

    if (batchId) {
      // Verify the batch exists
      const batch = await prisma.batch.findUnique({ where: { id: batchId } });
      if (!batch) return notFound("Batch not found");

      const certs = await prisma.certificate.findMany({
        where: { batchId },
        select: { id: true },
        orderBy: { certificate_code: "asc" },
      });

      if (certs.length === 0) {
        return badRequest("This batch has no certificates yet");
      }

      ids = certs.map((c) => c.id);
    } else {
      ids = certificateIds!;
    }

    // ── Generate each PDF and pack into a ZIP ──
    const zip = new JSZip();

    // Generate PDFs concurrently (bounded by DB connections / memory)
    const results = await Promise.allSettled(
      ids.map(async (id) => {
        const cert = await fetchCertificateWithRelations(id);
        if (!cert) throw new Error(`Certificate ${id} not found`);

        const pdfBuffer = await renderCertificatePdf(cert);
        const filename  = certFilename(cert);

        return { filename, pdfBuffer };
      })
    );

    let successCount = 0;
    const errors: string[] = [];

    for (const result of results) {
      if (result.status === "fulfilled") {
        zip.file(result.value.filename, result.value.pdfBuffer);
        successCount++;
      } else {
        errors.push(result.reason?.message ?? "Unknown error");
      }
    }

    if (successCount === 0) {
      return serverError(`All PDFs failed to generate: ${errors.join("; ")}`);
    }

    // ── Stream the ZIP back ──
    const zipBuffer = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });

    const zipFilename = batchId
      ? `batch_${batchId}_certificates.zip`
      : `certificates_${Date.now()}.zip`;

    return new Response(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type":        "application/zip",
        "Content-Length":      String(zipBuffer.length),
        "Content-Disposition": `attachment; filename="${zipFilename}"`,
        "Cache-Control":       "no-store",
        // Return a summary header so the caller knows about any partial failures
        ...(errors.length > 0 && {
          "X-Generation-Errors": String(errors.length),
        }),
      },
    });
  } catch (err) {
    console.error("[bulk-generate] error:", err);
    return serverError("Failed to generate bulk PDF ZIP");
  }
}

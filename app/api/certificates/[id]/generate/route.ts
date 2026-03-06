import { NextRequest } from "next/server";
import {
  getRequiredSession,
  notFound,
  serverError,
} from "@/lib/api";
import {
  fetchCertificateWithRelations,
  renderCertificatePdf,
  certFilename,
} from "@/lib/pdf";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/certificates/[id]/generate
 *
 * Streams a single certificate PDF back to the caller.
 * The response has Content-Disposition: attachment so the browser downloads it.
 * Change to `inline` if you want it to open in the browser's PDF viewer.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;

    const cert = await fetchCertificateWithRelations(id);
    if (!cert) return notFound("Certificate not found");

    const pdfBuffer = await renderCertificatePdf(cert);
    const filename  = certFilename(cert);

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type":        "application/pdf",
        "Content-Length":      String(pdfBuffer.length),
        "Content-Disposition": `attachment; filename="${filename}"`,
        // Prevent caching of generated documents
        "Cache-Control":       "no-store",
      },
    });
  } catch (err) {
    console.error("[generate] single PDF error:", err);
    return serverError("Failed to generate PDF");
  }
}

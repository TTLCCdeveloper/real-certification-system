import { NextRequest } from "next/server";
import {
  getRequiredSession,
  notFound,
  serverError,
} from "@/lib/api";
import {
  fetchCertificateWithRelations,
  renderTranscriptPdf,
  transcriptFilename,
} from "@/lib/pdf";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await getRequiredSession();
  if (error) return error;

  try {
    const { id } = await params;

    const cert = await fetchCertificateWithRelations(id);
    if (!cert) return notFound("Certificate not found");

    const pdfBuffer = await renderTranscriptPdf(cert);
    const filename = transcriptFilename(cert);

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdfBuffer.length),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[transcript] PDF error:", err);
    return serverError("Failed to generate transcript");
  }
}

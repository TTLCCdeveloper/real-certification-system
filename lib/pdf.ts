/**
 * lib/pdf.ts
 *
 * Shared helper that:
 *  1. Fetches a fully-populated certificate from the DB
 *  2. Resolves the logo as a base64 data URL (works in both dev & serverless)
 *  3. Renders the CertificateDocument to a PDF Buffer via @react-pdf/renderer
 */

import path from "path";
import fs from "fs";
import { renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/lib/prisma";
import {
  buildCertificateDocument,
  type CertificateData,
} from "@/components/certificates/certificate-document";
import {
  buildTranscriptDocument,
  type TranscriptData,
} from "@/components/certificates/transcript-document";

// ─── Logo resolution ─────────────────────────────────────────────────────────
// In Next.js the public folder is at <project-root>/public at build time
// and available under process.cwd()/public at runtime.
function getLogoBase64(): string {
  const logoPath = path.join(process.cwd(), "public", "logo.png");
  const buf = fs.readFileSync(logoPath);
  return `data:image/png;base64,${buf.toString("base64")}`;
}

// ─── Fetch a full certificate with all relations ──────────────────────────────
export async function fetchCertificateWithRelations(id: string) {
  return prisma.certificate.findUnique({
    where: { id },
    include: {
      batch: {
        include: {
          course: {
            include: {
              modules:    { orderBy: { order: "asc" } },
              signatories: true,
            },
          },
        },
      },
    },
  });
}

// ─── Render a single certificate to a PDF Buffer ──────────────────────────────
export async function renderCertificatePdf(
  cert: NonNullable<Awaited<ReturnType<typeof fetchCertificateWithRelations>>>
): Promise<Buffer> {
  const logoSrc = getLogoBase64();

  const data: CertificateData = {
    certificate: {
      id:               cert.id,
      first_names:      cert.first_names,
      last_name:        cert.last_name,
      mark:             cert.mark,
      decision:         cert.decision ?? null,
      certificate_code: cert.certificate_code,
    },
    batch: {
      start_date: cert.batch.start_date,
      end_date:   cert.batch.end_date,
    },
    course: {
      name:       cert.batch.course.name,
      cert_type:  cert.batch.course.cert_type,
      show_score: cert.batch.course.show_score,
    },
    modules:     cert.batch.course.modules,
    signatories: cert.batch.course.signatories,
    logoSrc,
  };

  // renderToBuffer is the server-side API of @react-pdf/renderer
  const buffer = await renderToBuffer(buildCertificateDocument(data));

  return Buffer.from(buffer);
}

// ─── Render a single transcript to a PDF Buffer ──────────────────────────────
export async function renderTranscriptPdf(
  cert: NonNullable<Awaited<ReturnType<typeof fetchCertificateWithRelations>>>
): Promise<Buffer> {
  const logoSrc = getLogoBase64();

  const data: TranscriptData = {
    certificate: {
      id: cert.id,
      first_names: cert.first_names,
      last_name: cert.last_name,
      national_id: cert.national_id,
      mark: cert.mark,
      decision: cert.decision ?? null,
      certificate_code: cert.certificate_code,
    },
    batch: {
      batch_code: cert.batch.batch_code,
      start_date: cert.batch.start_date,
      end_date: cert.batch.end_date,
    },
    course: {
      name: cert.batch.course.name,
      school_of_origin: cert.batch.course.school_of_origin,
      instructor: cert.batch.course.instructor,
    },
    modules: cert.batch.course.modules,
    logoSrc,
  };

  const buffer = await renderToBuffer(buildTranscriptDocument(data));

  return Buffer.from(buffer);
}

// ─── Safe filename helper ─────────────────────────────────────────────────────
export function certFilename(cert: { first_names: string; last_name: string; certificate_code: string }): string {
  const name = `${cert.first_names}_${cert.last_name}`
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "");
  const code = cert.certificate_code.replace(/\//g, "-");
  return `${name}_${code}.pdf`;
}

export function transcriptFilename(cert: { first_names: string; last_name: string; certificate_code: string }): string {
  const name = `${cert.first_names}_${cert.last_name}`
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "");
  const code = cert.certificate_code.replace(/\//g, "-");
  return `${name}_${code}_transcript.pdf`;
}

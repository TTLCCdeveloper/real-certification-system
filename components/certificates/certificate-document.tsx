/**
 * CertificateDocument
 *
 * A reusable @react-pdf/renderer template that mirrors the layout of the
 * original PHP / FPDF certificates. Pass in the data shape below and it
 * renders a ready-to-stream PDF document.
 *
 * Used by:
 *   GET  /api/certificates/[id]/generate  → single PDF
 *   POST /api/certificates/bulk-generate  → one PDF per cert (zipped by the caller)
 */

import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Font,
  type DocumentProps,
} from "@react-pdf/renderer";

// ─── Register Times New Roman variants ───────────────────────────────────────
Font.register({
  family: "Times",
  fonts: [
    { src: "Times-Roman",      fontStyle: "normal", fontWeight: "normal" },
    { src: "Times-Bold",       fontStyle: "normal", fontWeight: "bold"   },
    { src: "Times-Italic",     fontStyle: "italic",  fontWeight: "normal" },
    { src: "Times-BoldItalic", fontStyle: "italic",  fontWeight: "bold"   },
  ],
});

// ─── Colour palette (matches PHP originals) ──────────────────────────────────
const BRAND_BLUE = "#3F4792";
const DARK_NAVY  = "#091E3E";
const CERT_RED   = "#FF0000";
const WATERMARK  = "#C8C8C8";

// ─── Data shape ───────────────────────────────────────────────────────────────
export type CertificateData = {
  certificate: {
    id:               string;
    first_names:      string;
    last_name:        string;
    mark:             number;
    decision?:        "PASS" | "FAIL" | null;
    certificate_code: string;
  };
  batch: {
    start_date: Date | string;
    end_date:   Date | string;
  };
  course: {
    name:       string;
    cert_type:  "TRAINING_CERTIFICATE" | "CERTIFICATE_OF_ATTENDANCE";
    show_score: boolean;
  };
  modules:     { title: string; order: number }[];
  signatories: { title: string; type: "COURSE" | "INSTITUTIONAL" }[];
  logoSrc:     string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatDateRange(start: Date | string, end: Date | string): string {
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const s = new Date(start).toLocaleDateString("en-GB", opts);
  const e = new Date(end).toLocaleDateString("en-GB", opts);
  return `${s} – ${e}`;
}

// ─── Watermark ───────────────────────────────────────────────────────────────
// One segment is ~90 characters. Repeated 4× it is far wider than A4 (595pt)
// at 6pt font, so the row always fills the page with no wrapping.
// The container has overflow:"hidden" which clips the extra width cleanly.
const WM_SEGMENT =
  "Harare Institute of Technology  Technology Transfer, Licensing and Commercialization Center  ";

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 50,
    paddingTop:        60,
    paddingBottom:     40,
    backgroundColor:   "#FFFFFF",
    fontFamily:        "Times",
  },

  // ── Watermark ──────────────────────────────────────────────────────────────
  watermarkContainer: {
    position: "absolute",
    top:      0,
    left:     0,
    width:    1200,
    bottom:   0,
    overflow: "hidden",
  },
  watermarkRow: {
    fontSize:    6,
    color:       WATERMARK,
    fontFamily:  "Times",
    fontWeight:  "bold",
    lineHeight:  1.5,
    paddingLeft: 4,
  },

  // ── Content wrapper ────────────────────────────────────────────────────────
  content: {
    flex:           1,
    flexDirection:  "column",
    alignItems:     "center",
  },

  // ── Logo ───────────────────────────────────────────────────────────────────
  logo: {
    width:        130,
    height:       65,
    objectFit:    "contain",
    marginBottom: 20,
    marginTop:    40,
  },

  // ── Certificate type title ─────────────────────────────────────────────────
  certTitle: {
    fontSize:      22,
    fontWeight:    "bold",
    color:         BRAND_BLUE,
    textAlign:     "center",
    marginBottom:  20,
    letterSpacing: 1.5,
  },

  // ── Body copy ──────────────────────────────────────────────────────────────
  preamble: {
    fontSize:     12,
    color:        DARK_NAVY,
    textAlign:    "center",
    marginBottom: 12,
  },
  recipientName: {
    fontSize:     22,
    fontWeight:   "bold",
    fontStyle:    "italic",
    color:        BRAND_BLUE,
    textAlign:    "center",
    marginBottom: 12,
  },
  completionText: {
    fontSize:     12,
    color:        DARK_NAVY,
    textAlign:    "center",
    marginBottom: 18,
  },
  courseName: {
    fontSize:      18,
    fontWeight:    "bold",
    color:         BRAND_BLUE,
    textAlign:     "center",
    marginBottom:  16,
    letterSpacing: 0.8,
  },

  // ── Modules ────────────────────────────────────────────────────────────────
  modulesContainer: {
    width:        "100%",
    alignItems:   "center",
    marginBottom: 4,
  },
  moduleItem: {
    fontSize:     13,
    color:        BRAND_BLUE,
    textAlign:    "center",
    marginBottom: 6,
  },

  // ── Score / date ───────────────────────────────────────────────────────────
  score: {
    fontSize:     13,
    fontWeight:   "bold",
    color:        DARK_NAVY,
    textAlign:    "center",
    marginTop:    10,
    marginBottom: 10,
  },
  dateText: {
    fontSize:     13,
    fontWeight:   "bold",
    color:        BRAND_BLUE,
    textAlign:    "center",
    marginTop:    6,
    marginBottom: 30,
  },

  // ── Signatures ─────────────────────────────────────────────────────────────
  signaturesRow: {
    flexDirection:   "row",
    justifyContent:  "space-between",
    width:           "100%",
    paddingHorizontal: 10,
    marginTop:       70,
  },
  signatureBlock: {
    width:       "44%",
    alignItems:  "center",
  },
  signatureLine: {
    width:             "100%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    marginBottom:      6,
  },
  signatureTitle: {
    fontSize:     12,
    fontWeight:   "bold",
    color:        "#000000",
    textAlign:    "center",
    marginBottom: 3,
  },
  signatureSubtitle: {
    fontSize:   9,
    color:      "#000000",
    textAlign:  "center",
    lineHeight: 1.5,
  },

  // ── Certificate number ─────────────────────────────────────────────────────
  certCode: {
    fontSize:  12,
    color:     CERT_RED,
    textAlign: "right",
    width:     "100%",
    marginTop: 16,
  },
});

// ─── Watermark layer ─────────────────────────────────────────────────────────
// Each row is WM_SEGMENT repeated 4×, which is much wider than the A4 page.
// The container clips the overflow so no text wraps back to the left edge.
function Watermark() {
  const rowText = WM_SEGMENT.repeat(6);
  // 95 rows × (6pt × 1.5 lineHeight = 9pt/row) ≈ 855pt — covers full A4 height (842pt).
  const rows = Array.from({ length: 95 });

  return (
    <View style={styles.watermarkContainer} fixed>
      {rows.map((_, i) => (
        <View key={i} style={{ width: 1500 }}>
          <Text style={styles.watermarkRow}>
            {rowText}
          </Text>
        </View>
      ))}
    </View>
  );
}

// ─── Signatory block ─────────────────────────────────────────────────────────
function SignatureBlock({ title }: { title: string }) {
  const commaIdx = title.indexOf(",");
  const label    = commaIdx >= 0 ? title.slice(0, commaIdx).trim() : title;
  const subtitle = commaIdx >= 0 ? title.slice(commaIdx + 1).trim() : "";

  return (
    <View style={styles.signatureBlock}>
      <View style={styles.signatureLine} />
      <Text style={styles.signatureTitle}>{label}</Text>
      {subtitle ? (
        <Text style={styles.signatureSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

// ─── Main document component (for React trees) ───────────────────────────────
export function CertificateDocument({ data }: { data: CertificateData }) {
  return buildCertificateDocument(data);
}

/**
 * Factory used by server-side renderToBuffer / renderToStream.
 * Returns ReactElement<DocumentProps> directly (not a wrapper component).
 */
export function buildCertificateDocument(
  data: CertificateData
): React.ReactElement<DocumentProps> {
  const { certificate, batch, course, modules, signatories, logoSrc } = data;

  const certTypeLabel =
    course.cert_type === "CERTIFICATE_OF_ATTENDANCE"
      ? "CERTIFICATE OF ATTENDANCE"
      : "TRAINING CERTIFICATE";

  const fullName     = `${certificate.first_names} ${certificate.last_name}`;
  const dateRange    = formatDateRange(batch.start_date, batch.end_date);
  const sortedMods   = [...modules].sort((a, b) => a.order - b.order);

  const courseSig        = signatories.find((s) => s.type === "COURSE");
  const institutionalSig = signatories.find((s) => s.type === "INSTITUTIONAL");

  return (
    <Document
      title={`Certificate – ${fullName}`}
      author="Harare Institute of Technology"
      subject={course.name}
    >
      <Page size="A4" style={styles.page}>

        {/* ── Watermark (absolute, behind everything) ── */}
        <Watermark />

        {/* ── Certificate content ── */}
        <View style={styles.content}>

          {/* Logo */}
          <Image src={logoSrc} style={styles.logo} />

          {/* Single-line title — matches PHP originals */}
          <Text style={styles.certTitle}>{certTypeLabel}</Text>

          {/* Preamble */}
          <Text style={styles.preamble}>This is to certify that</Text>

          {/* Recipient */}
          <Text style={styles.recipientName}>{fullName}</Text>

          {/* Completion sentence */}
          <Text style={styles.completionText}>
            {course.cert_type === "CERTIFICATE_OF_ATTENDANCE"
              ? "attended a short course in"
              : "has successfully undergone a short course training in"}
          </Text>

          {/* Course name */}
          <Text style={styles.courseName}>{course.name.toUpperCase()}</Text>

          {/* Modules list */}
          {sortedMods.length > 0 && (
            <View style={styles.modulesContainer}>
              {sortedMods.map((mod) => (
                <Text key={mod.order} style={styles.moduleItem}>
                  {mod.title}
                </Text>
              ))}
            </View>
          )}

          {/* Score / decision */}
          {course.show_score && certificate.decision != null && (
            <Text style={styles.score}>
              Overall Decision:{"  "}{certificate.decision} ({certificate.mark}%)
            </Text>
          )}
          {course.show_score && certificate.decision == null && (
            <Text style={styles.score}>
              Overall Score:{"  "}{certificate.mark}%
            </Text>
          )}

          {/* Date range */}
          <Text style={styles.dateText}>{dateRange}</Text>

          {/* Signatures — Dean (COURSE) left, Director (INSTITUTIONAL) right */}
          <View style={styles.signaturesRow}>
            {courseSig        && <SignatureBlock title={courseSig.title}        />}
            {institutionalSig && <SignatureBlock title={institutionalSig.title} />}
          </View>

          {/* Certificate number */}
          <Text style={styles.certCode}>{certificate.certificate_code}</Text>

        </View>
      </Page>
    </Document>
  );
}

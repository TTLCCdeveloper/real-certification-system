import React from "react";
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  type DocumentProps,
} from "@react-pdf/renderer";

Font.register({
  family: "Times",
  fonts: [
    { src: "Times-Roman", fontStyle: "normal", fontWeight: "normal" },
    { src: "Times-Bold", fontStyle: "normal", fontWeight: "bold" },
    { src: "Times-Italic", fontStyle: "italic", fontWeight: "normal" },
  ],
});

const BRAND_BLUE = "#3F4792";
const DARK_NAVY = "#091E3E";
const LIGHT_BLUE = "#E8ECFA";
const BORDER = "#AEB7D6";
const MUTED = "#4B5563";
const WATERMARK = "#D7D7D7";

export type TranscriptData = {
  certificate: {
    id: string;
    first_names: string;
    last_name: string;
    national_id?: string | null;
    mark: number;
    decision?: "PASS" | "FAIL" | null;
    certificate_code: string;
  };
  batch: {
    batch_code: string;
    start_date: Date | string;
    end_date: Date | string;
  };
  course: {
    name: string;
    school_of_origin: string;
    instructor: string;
  };
  modules: { title: string; order: number }[];
  logoSrc: string;
};

function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateRange(start: Date | string, end: Date | string) {
  return `${formatDate(start)} - ${formatDate(end)}`;
}

const WM_SEGMENT =
  "Harare Institute of Technology  Technology Transfer, Licensing and Commercialization Center  ";

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 46,
    paddingTop: 42,
    paddingBottom: 36,
    backgroundColor: "#FFFFFF",
    fontFamily: "Times",
    color: DARK_NAVY,
  },
  watermarkContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 1200,
    bottom: 0,
    overflow: "hidden",
  },
  watermarkRow: {
    fontSize: 6,
    color: WATERMARK,
    fontWeight: "bold",
    lineHeight: 1.6,
    paddingLeft: 4,
  },
  header: {
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: BRAND_BLUE,
    paddingBottom: 14,
    marginBottom: 20,
  },
  logo: {
    width: 120,
    height: 60,
    objectFit: "contain",
    marginBottom: 8,
  },
  institution: {
    fontSize: 13,
    fontWeight: "bold",
    color: BRAND_BLUE,
    textAlign: "center",
    textTransform: "uppercase",
  },
  center: {
    fontSize: 10,
    color: MUTED,
    textAlign: "center",
    marginTop: 3,
  },
  title: {
    fontSize: 19,
    fontWeight: "bold",
    color: BRAND_BLUE,
    textAlign: "center",
    marginTop: 18,
    marginBottom: 18,
    letterSpacing: 1.2,
  },
  section: {
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 14,
  },
  sectionHeader: {
    backgroundColor: LIGHT_BLUE,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 6,
    paddingHorizontal: 9,
  },
  sectionHeaderText: {
    fontSize: 10,
    fontWeight: "bold",
    color: BRAND_BLUE,
    textTransform: "uppercase",
  },
  detailGrid: {
    padding: 9,
    gap: 7,
  },
  detailRow: {
    flexDirection: "row",
  },
  label: {
    width: 130,
    fontSize: 10,
    fontWeight: "bold",
    color: MUTED,
  },
  value: {
    flex: 1,
    fontSize: 10,
    color: DARK_NAVY,
  },
  modulesTable: {
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: LIGHT_BLUE,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  tableHeaderCell: {
    fontSize: 9,
    fontWeight: "bold",
    color: BRAND_BLUE,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E6F2",
    minHeight: 28,
  },
  tableCell: {
    fontSize: 10,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  moduleNo: {
    width: 45,
    textAlign: "center",
  },
  moduleTitle: {
    flex: 1,
  },
  moduleResult: {
    width: 90,
    textAlign: "center",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
    paddingTop: 8,
  },
  summaryBox: {
    borderWidth: 1,
    borderColor: BRAND_BLUE,
    minWidth: 130,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 8,
    color: MUTED,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "bold",
    color: BRAND_BLUE,
  },
  footer: {
    position: "absolute",
    left: 46,
    right: 46,
    bottom: 28,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 9,
    color: MUTED,
  },
  code: {
    fontSize: 10,
    fontWeight: "bold",
    color: BRAND_BLUE,
  },
});

function Watermark() {
  const rowText = WM_SEGMENT.repeat(6);
  const rows = Array.from({ length: 95 });

  return (
    <View style={styles.watermarkContainer} fixed>
      {rows.map((_, i) => (
        <View key={i} style={{ width: 1500 }}>
          <Text style={styles.watermarkRow}>{rowText}</Text>
        </View>
      ))}
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export function buildTranscriptDocument(
  data: TranscriptData
): React.ReactElement<DocumentProps> {
  const { certificate, batch, course, modules, logoSrc } = data;
  const fullName = `${certificate.first_names} ${certificate.last_name}`;
  const sortedModules = [...modules].sort((a, b) => a.order - b.order);
  const decision = certificate.decision ?? (certificate.mark >= 50 ? "PASS" : "FAIL");

  return (
    <Document
      title={`Transcript - ${fullName}`}
      author="Harare Institute of Technology"
      subject={course.name}
    >
      <Page size="A4" style={styles.page}>
        <Watermark />

        <View style={styles.header}>
          <Image src={logoSrc} style={styles.logo} />
          <Text style={styles.institution}>Harare Institute of Technology</Text>
          <Text style={styles.center}>
            Technology Transfer, Licensing and Commercialisation Centre
          </Text>
        </View>

        <Text style={styles.title}>TRAINING TRANSCRIPT</Text>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>Participant Details</Text>
          </View>
          <View style={styles.detailGrid}>
            <DetailRow label="Name" value={fullName} />
            <DetailRow label="National ID" value={certificate.national_id || "N/A"} />
            <DetailRow label="Certificate Number" value={certificate.certificate_code} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>Course Details</Text>
          </View>
          <View style={styles.detailGrid}>
            <DetailRow label="Course" value={course.name} />
            <DetailRow label="School of Origin" value={course.school_of_origin} />
            <DetailRow label="Instructor" value={course.instructor} />
            <DetailRow label="Batch" value={batch.batch_code} />
            <DetailRow label="Training Period" value={formatDateRange(batch.start_date, batch.end_date)} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>Modules Covered</Text>
          </View>
          <View style={styles.modulesTable}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, styles.moduleNo]}>No.</Text>
              <Text style={[styles.tableHeaderCell, styles.moduleTitle]}>Module</Text>
              <Text style={[styles.tableHeaderCell, styles.moduleResult]}>Result</Text>
            </View>
            {sortedModules.length > 0 ? (
              sortedModules.map((module, index) => (
                <View key={`${module.order}-${module.title}`} style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.moduleNo]}>{index + 1}</Text>
                  <Text style={[styles.tableCell, styles.moduleTitle]}>{module.title}</Text>
                  <Text style={[styles.tableCell, styles.moduleResult]}>Completed</Text>
                </View>
              ))
            ) : (
              <View style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.moduleNo]}>1</Text>
                <Text style={[styles.tableCell, styles.moduleTitle]}>{course.name}</Text>
                <Text style={[styles.tableCell, styles.moduleResult]}>Completed</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Overall Score</Text>
            <Text style={styles.summaryValue}>{certificate.mark}%</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Decision</Text>
            <Text style={styles.summaryValue}>{decision}</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>Generated on {formatDate(new Date())}</Text>
          <Text style={styles.code}>{certificate.certificate_code}</Text>
        </View>
      </Page>
    </Document>
  );
}

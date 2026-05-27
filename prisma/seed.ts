import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { generateCertificateCodes } from "../lib/certificate-code";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // ─── Admin member ────────────────────────────────────────────────────────────
  await prisma.member.upsert({
    where: { email: "ttlccdevelopers@hit.ac.zw" },
    update: {},
    create: {
      email: "ttlccdevelopers@hit.ac.zw",
      role: "admin",
    },
  });
  console.log("✅ Seeded admin member: ttlccdevelopers@hit.ac.zw");

  // ─── Sample courses ──────────────────────────────────────────────────────────
  const courseSeedData = [
    {
      name: "WordPress Web Designing",
      school_of_origin: "School of Information Science and Technology",
      instructor: "T. Moyo",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Introduction to WordPress",
        "Theme Customisation",
        "Plugin Development",
        "WooCommerce & E-Commerce",
        "SEO & Site Optimisation",
      ],
      signatories: [
        { title: "Dean, School of Information Science and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "Solar Energy Systems",
      school_of_origin: "School of Engineering and Technology",
      instructor: "E. Chikwanda",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Solar Resource Assessment",
        "PV System Design",
        "Charge Controllers & Inverters",
        "Installation & Commissioning",
        "Maintenance & Troubleshooting",
      ],
      signatories: [
        { title: "Dean, School of Engineering and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "Programmable Logic Controllers (PLC)",
      school_of_origin: "School of Engineering and Technology",
      instructor: "R. Mupambi",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Introduction to PLCs",
        "Ladder Logic Programming",
        "I/O Configuration & Wiring",
        "HMI Integration",
      ],
      signatories: [
        { title: "Dean, School of Engineering and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "SCADA Systems",
      school_of_origin: "School of Information Science and Technology",
      instructor: "F. Nyamadzawo",
      cert_type: "CERTIFICATE_OF_ATTENDANCE" as const,
      show_score: false,
      modules: [],
      signatories: [
        { title: "Dean, School of Information Science and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "Non-Destructive Testing (NDT)",
      school_of_origin: "School of Engineering and Technology",
      instructor: "B. Sithole",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Ultrasonic Testing",
        "Magnetic Particle Inspection",
        "Radiographic Testing",
      ],
      signatories: [
        { title: "Dean, School of Engineering and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "Information Technology Essentials",
      school_of_origin: "School of Information Science and Technology",
      instructor: "C. Mutasa",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Computer Hardware & OS",
        "Networking Fundamentals",
        "Cybersecurity Basics",
        "Cloud Computing",
        "Database Management",
      ],
      signatories: [
        { title: "Dean, School of Information Science and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "Intruder Alarm Systems",
      school_of_origin: "School of Engineering and Technology",
      instructor: "P. Gumbo",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Alarm System Design",
        "Sensors & Detectors",
        "Control Panels",
        "Wiring & Installation",
        "Testing & Commissioning",
        "Maintenance",
        "Standards & Compliance",
        "Fault Finding",
        "System Upgrades",
      ],
      signatories: [
        { title: "Dean, School of Engineering and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "AC Drives & Variable Speed Drives",
      school_of_origin: "School of Engineering and Technology",
      instructor: "K. Marufu",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Fundamentals of AC Drives",
        "Drive Selection & Sizing",
        "Installation & Wiring",
        "Parameter Configuration",
        "Troubleshooting",
        "Energy Savings & Efficiency",
      ],
      signatories: [
        { title: "Dean, School of Engineering and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
    {
      name: "Digital Forensics",
      school_of_origin: "School of Information Science and Technology",
      instructor: "A. Nhamo",
      cert_type: "TRAINING_CERTIFICATE" as const,
      show_score: true,
      modules: [
        "Introduction to Digital Forensics",
        "Evidence Collection & Preservation",
        "File System Analysis",
        "Network Forensics",
        "Mobile Device Forensics",
        "Forensic Reporting",
      ],
      signatories: [
        { title: "Dean, School of Information Science and Technology", type: "COURSE" as const },
        { title: "Director, Technology Transfer, Licensing and Commercialization Center", type: "INSTITUTIONAL" as const },
      ],
    },
  ];

  for (const data of courseSeedData) {
    const existing = await prisma.course.findFirst({ where: { name: data.name } });
    if (existing) {
      console.log(`⏭️  Skipped (already exists): ${data.name}`);
      continue;
    }

    const course = await prisma.course.create({
      data: {
        name: data.name,
        school_of_origin: data.school_of_origin,
        instructor: data.instructor,
        cert_type: data.cert_type,
        show_score: data.show_score,
        modules: {
          create: data.modules.map((title, i) => ({ title, order: i + 1 })),
        },
        signatories: {
          create: data.signatories,
        },
      },
    });
    console.log(`✅ Seeded course: ${course.name}`);
  }

  // ─── Sample batch + certificate (for testing PDF generation) ─────────────────
  const wpCourse = await prisma.course.findFirst({
    where: { name: "WordPress Web Designing" },
  });

  if (wpCourse) {
    const batchCode = "HITLC2-WP-2026-001";
    const existingBatch = await prisma.batch.findUnique({ where: { batch_code: batchCode } });

    if (!existingBatch) {
      const batch = await prisma.batch.create({
        data: {
          batch_code: batchCode,
          start_date: new Date("2026-01-13"),
          end_date: new Date("2026-01-17"),
          courseId: wpCourse.id,
        },
      });

      const [certificateCode] = await generateCertificateCodes(prisma, 1, new Date("2026-01-13"));

      await prisma.certificate.create({
        data: {
          first_names: "Tatenda Brian",
          last_name: "Moyo",
          national_id: "63-123456T78",
          mark: 82,
          decision: "PASS",
          certificate_code: certificateCode,
          batchId: batch.id,
        },
      });

      console.log(`✅ Seeded sample batch: ${batchCode} with 1 certificate`);
    } else {
      console.log(`⏭️  Skipped sample batch (already exists): ${batchCode}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

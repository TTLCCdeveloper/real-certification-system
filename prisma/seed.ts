import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.member.upsert({
    where: { email: "ttlccdevelopers@hit.ac.zw" },
    update: {},
    create: {
      email: "ttlccdevelopers@hit.ac.zw",
      role: "admin",
    },
  });

  console.log("✅ Seeded admin member: ttlccdevelopers@hit.ac.zw");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

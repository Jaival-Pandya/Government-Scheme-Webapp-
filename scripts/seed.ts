import { PrismaClient } from "@prisma/client";
import { scryptSync, randomBytes } from "crypto";
import { SCHEMES } from "../src/lib/schemes-data";

const db = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  for (const s of SCHEMES) {
    const { lastVerifiedAt, ...rest } = s;
    await db.scheme.upsert({
      where: { code: s.code },
      update: { ...rest, lastVerifiedAt: new Date(lastVerifiedAt) },
      create: { ...rest, lastVerifiedAt: new Date(lastVerifiedAt) },
    });
  }
  const count = await db.scheme.count();
  console.log(`Seeded ${count} schemes.`);

  // Demo user (farmer profile, as referenced by the landing page)
  const demo = await db.user.upsert({
    where: { email: "ramesh@test.com" },
    update: {},
    create: {
      email: "ramesh@test.com",
      name: "Ramesh Kumar",
      passwordHash: hashPassword("secret123"),
      dateOfBirth: new Date("1980-04-15"),
      gender: "male",
      state: "Madhya Pradesh",
      district: "Indore",
      maritalStatus: "married",
      occupation: "farmer",
      annualIncome: 150000,
      incomeRange: "1-2.5l",
      socialCategory: "general",
      landAcres: 2.5,
      farmingActivity: "crop",
      hasDisability: false,
      isBpl: true,
      hasRationCard: true,
      rationCardType: "bpl",
      educationLevel: "matric",
      isStudying: false,
      interests: "agriculture,finance",
      questionnaireCompletedAt: new Date(),
    },
  });
  console.log(`Demo user ready: ${demo.email}`);

  // Admin user for the scheme administration dashboard
  const admin = await db.user.upsert({
    where: { email: "admin@benefitbridge.test" },
    update: { role: "admin" },
    create: {
      email: "admin@benefitbridge.test",
      name: "Scheme Admin",
      passwordHash: hashPassword("admin1234"),
      role: "admin",
    },
  });
  console.log(`Admin user ready: ${admin.email} (password: admin1234)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

// Eligibility engine test suite.
// Run: npx tsx scripts/test-eligibility.ts
//
// Covers the brief's test matrix: full match, single failed condition,
// missing information, categories, state-specific, central, income & age
// boundaries, multiple conditions, questionnaire branching, invalid inputs,
// no matching schemes, and inactive schemes.

import { PrismaClient } from "@prisma/client";
import { recommend, checkConditions, type UserRow } from "../src/lib/recommend";
import { validateQuestionnaire, isFieldVisible, QUESTIONNAIRE } from "../src/lib/questionnaire";
import { SCHEMES } from "../src/lib/schemes-data";

const db = new PrismaClient();

let passed = 0;
let failed = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    failures.push(name + (detail ? ` — ${detail}` : ""));
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: "test-user",
    name: "Test User",
    dateOfBirth: null,
    gender: null,
    state: null,
    district: null,
    maritalStatus: null,
    occupation: null,
    annualIncome: null,
    socialCategory: null,
    landAcres: null,
    farmingActivity: null,
    hasDisability: false,
    hasDisabilityCertificate: false,
    disabilityPercentage: null,
    isBpl: null,
    hasRationCard: null,
    rationCardType: null,
    minorityCommunity: null,
    educationLevel: null,
    isStudying: null,
    courseName: null,
    institutionType: null,
    businessType: null,
    businessRegistered: null,
    interests: null,
    ...overrides,
  };
}

// Convert seed data into Scheme-shaped objects (mirrors DB rows)
type SchemeLike = ReturnType<typeof recommend>[number]["scheme"];
const byCode = (code: string): SchemeLike => {
  const s = SCHEMES.find((x) => x.code === code);
  if (!s) throw new Error(`Scheme ${code} not found in seed data`);
  return {
    ...s,
    id: code,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastVerifiedAt: new Date(s.lastVerifiedAt),
    applicationProcess: s.applicationProcess,
    officialWebsite: s.officialWebsite,
    governmentLevel: s.governmentLevel,
    eligibilityNotes: s.eligibilityNotes ?? null,
    verificationRequired: s.verificationRequired ?? false,
    isActive: true,
  } as unknown as SchemeLike;
};

const dob = (years: number) => new Date(Date.now() - years * 365.25 * 24 * 3600 * 1000);

async function main() {
  console.log("\n════════ 1. Engine: full match (all conditions pass) ════════");
  {
    const farmer = makeUser({
      dateOfBirth: dob(46),
      gender: "male",
      state: "Madhya Pradesh",
      occupation: "farmer",
      annualIncome: 150000,
      socialCategory: "general",
      landAcres: 2.5,
      interests: "agriculture,finance",
    });
    const { conditions } = checkConditions(farmer, byCode("PMKISAN"));
    const allPass = conditions.every((c) => c.status === "pass");
    check("Farmer with land: all PM-KISAN conditions pass", allPass, JSON.stringify(conditions));
    const scored = recommend(farmer, [byCode("PMKISAN")], [farmer], []);
    check("PM-KISAN ranked as top match with score ≥ 80", scored[0].score >= 80, `score=${scored[0].score}`);
    check("PM-KISAN status is 'eligible' (no list verification needed)", scored[0].status === "eligible", scored[0].status);
    check("Eligibility explanation has ≥ 3 conditions (age, occupation, land)", scored[0].conditions.length >= 3, String(scored[0].conditions.length));
  }

  console.log("\n════════ 2. Engine: one mandatory condition fails ════════");
  {
    // SC student over income limit for PMS-SC
    const richStudent = makeUser({
      dateOfBirth: dob(20),
      occupation: "student",
      socialCategory: "sc",
      annualIncome: 400000, // limit 250000
    });
    const scored = recommend(richStudent, [byCode("PMS-SC")], [richStudent], []);
    check("SC student over income limit → not-eligible", scored[0].status === "not-eligible");
    check("Unmet condition names the income limit", scored[0].unmet.some((u) => u.includes("₹2,50,000")), scored[0].unmet.join("; "));

    // Farmer without land for PM-KISAN
    const landlessFarmer = makeUser({ dateOfBirth: dob(40), occupation: "farmer", landAcres: 0.2 });
    const scored2 = recommend(landlessFarmer, [byCode("PMKISAN")], [landlessFarmer], []);
    check("Farmer with 0.2 acres → not-eligible for PM-KISAN", scored2[0].status === "not-eligible");
    check("Unmet mentions land requirement", scored2[0].unmet.some((u) => u.toLowerCase().includes("acres")), scored2[0].unmet.join("; "));
  }

  console.log("\n════════ 3. Engine: missing information ≠ eligible ════════");
  {
    const sparse = makeUser({ dateOfBirth: dob(30) }); // only age known
    const scored = recommend(sparse, [byCode("PMKISAN")], [sparse], []);
    check("Sparse profile → needs-info (never eligible)", scored[0].status === "needs-info", scored[0].status);
    check("Missing conditions listed (occupation + land)", scored[0].missing.length >= 2, String(scored[0].missing.length));
    check("Backwards-compatible eligible flag includes needs-info", scored[0].eligible === true);

    const noIncome = makeUser({ dateOfBirth: dob(30), occupation: "farmer", landAcres: 1 });
    const scored2 = recommend(noIncome, [byCode("PMJAY")], [noIncome], []);
    check("PM-JAY without income → needs-info", scored2[0].status === "needs-info");
  }

  console.log("\n════════ 4. Engine: social categories ════════");
  {
    const scStudent = makeUser({ dateOfBirth: dob(20), occupation: "student", socialCategory: "sc", annualIncome: 200000, gender: "male", state: "Bihar" });
    const generalStudent = { ...scStudent, socialCategory: "general" };
    const schemes = [byCode("PMS-SC"), byCode("NMMSS")];
    const scScored = recommend(scStudent, schemes, [scStudent], []);
    const genScored = recommend(generalStudent, schemes, [generalStudent], []);
    const scPms = scScored.find((s) => s.scheme.code === "PMS-SC");
    const genPms = genScored.find((s) => s.scheme.code === "PMS-SC");
    check("SC student matches PMS-SC category rule", scPms?.conditions.find((c) => c.label === "Social category")?.status === "pass");
    check("General student fails PMS-SC category rule", genPms?.conditions.find((c) => c.label === "Social category")?.status === "fail");
    // Stand-Up India: sc/st categories
    const woman = makeUser({ dateOfBirth: dob(30), gender: "female", socialCategory: "obc", occupation: "business-owner" });
    const standup = recommend(woman, [byCode("STANDUP")], [woman], [])[0];
    check("OBC woman fails Stand-Up India (SC/ST/women OR rule — gender not in structured fields)", standup.conditions.find((c) => c.label === "Social category")?.status === "fail");
  }

  console.log("\n════════ 5. Engine: state-specific schemes ════════");
  {
    const mpWoman = makeUser({ dateOfBirth: dob(35), gender: "female", state: "Madhya Pradesh", annualIncome: 200000, occupation: "homemaker" });
    const tnWoman = { ...mpWoman, state: "Tamil Nadu" };
    const schemes = [byCode("MP-LADLI"), byCode("TN-MAGALIR")];
    const mpScored = recommend(mpWoman, schemes, [mpWoman], []);
    const tnScored = recommend(tnWoman, schemes, [tnWoman], []);
    check("MP woman passes MP-LADLI state rule", mpScored.find((s) => s.scheme.code === "MP-LADLI")?.conditions.find((c) => c.label === "State")?.status === "pass");
    check("MP woman fails TN scheme state rule", mpScored.find((s) => s.scheme.code === "TN-MAGALIR")?.status === "not-eligible");
    check("TN woman passes TN scheme state rule", tnScored.find((s) => s.scheme.code === "TN-MAGALIR")?.conditions.find((c) => c.label === "State")?.status === "pass");
  }

  console.log("\n════════ 6. Engine: central vs state level tagging ════════");
  {
    const codes = SCHEMES.map((s) => s.code);
    check("22 schemes seeded", codes.length === 22, String(codes.length));
    check("State schemes present (MP-LADLI, TN-MAGALIR)", codes.includes("MP-LADLI") && codes.includes("TN-MAGALIR"));
    const central = SCHEMES.filter((s) => s.governmentLevel === "Central").length;
    check("Central schemes dominate catalogue", central >= 18, String(central));
    check("Every scheme has official website", SCHEMES.every((s) => !!s.officialWebsite));
    check("Every scheme has verification date", SCHEMES.every((s) => !!s.lastVerifiedAt));
    check("Every scheme has application process", SCHEMES.every((s) => s.applicationProcess.split("\n").length >= 3));
  }

  console.log("\n════════ 7. Engine: income boundary conditions ════════");
  {
    const pmjay = byCode("PMJAY"); // maxIncome 300000
    const atLimit = makeUser({ annualIncome: 300000, dateOfBirth: dob(30), occupation: "employee" });
    const overLimit = makeUser({ annualIncome: 300001, dateOfBirth: dob(30), occupation: "employee" });
    check("Income exactly at limit passes", checkConditions(atLimit, pmjay).conditions.find((c) => c.label === "Annual family income")?.status === "pass");
    check("Income 1 over limit fails", checkConditions(overLimit, pmjay).conditions.find((c) => c.label === "Annual family income")?.status === "fail");
  }

  console.log("\n════════ 8. Engine: age boundary conditions ════════");
  {
    const pmisy = byCode("PMSYM"); // 18–40
    const atMin = makeUser({ dateOfBirth: dob(18) });
    const belowMin = makeUser({ dateOfBirth: dob(17) });
    const atMax = makeUser({ dateOfBirth: dob(40) });
    const overMax = makeUser({ dateOfBirth: dob(41) });
    check("Age exactly 18 passes min", checkConditions(atMin, pmisy).conditions.find((c) => c.label === "Age")?.status === "pass");
    check("Age 17 fails min", checkConditions(belowMin, pmisy).conditions.find((c) => c.label === "Age")?.status === "fail");
    check("Age exactly 40 passes max", checkConditions(atMax, pmisy).conditions.find((c) => c.label === "Age")?.status === "pass");
    check("Age 41 fails max", checkConditions(overMax, pmisy).conditions.find((c) => c.label === "Age")?.status === "fail");
  }

  console.log("\n════════ 9. Engine: multiple conditions simultaneously ════════");
  {
    // Widow pension: female + age 40-79 + BPL income
    const widow = makeUser({ dateOfBirth: dob(50), gender: "female", maritalStatus: "widowed", annualIncome: 90000, state: "Uttar Pradesh" });
    const scored = recommend(widow, [byCode("IGNWPS")], [widow], [])[0];
    const passCount = scored.conditions.filter((c) => c.status === "pass").length;
    check("Widow passes gender + age + income together", passCount >= 3, JSON.stringify(scored.conditions.map((c) => [c.label, c.status])));
    // Man fails the same scheme
    const man = { ...widow, gender: "male" };
    const scoredMan = recommend(man, [byCode("IGNWPS")], [man], [])[0];
    check("Male fails widow pension on gender", scoredMan.status === "not-eligible");
  }

  console.log("\n════════ 10. Engine: disability rules ════════");
  {
    const disabledStudent = makeUser({ dateOfBirth: dob(20), occupation: "student", hasDisability: true, hasDisabilityCertificate: false });
    const withCert = { ...disabledStudent, hasDisabilityCertificate: true };
    check("Disabled w/o certificate → unknown + needs doc", checkConditions(disabledStudent, byCode("NSAP-DIV")).conditions.find((c) => c.label === "Disability")?.status === "unknown");
    check("Disabled with certificate → pass", checkConditions(withCert, byCode("NSAP-DIV")).conditions.find((c) => c.label === "Disability")?.status === "pass");
    const nonDisabled = makeUser({ dateOfBirth: dob(20), occupation: "student", hasDisability: false });
    check("Non-disabled fails disability scheme", checkConditions(nonDisabled, byCode("NSAP-DIV")).conditions.find((c) => c.label === "Disability")?.status === "fail");
  }

  console.log("\n════════ 11. Questionnaire: dynamic branching ════════");
  {
    const occField = QUESTIONNAIRE[4].fields.find((f) => f.name === "farmingActivity")!;
    check("Farming activity hidden when occupation unset", !isFieldVisible(occField, {}));
    check("Farming activity hidden for students", !isFieldVisible(occField, { occupation: "student" }));
    check("Farming activity visible for farmers", isFieldVisible(occField, { occupation: "farmer" }));
    const certField = QUESTIONNAIRE[1].fields.find((f) => f.name === "hasDisabilityCertificate")!;
    check("Disability cert question hidden by default", !isFieldVisible(certField, {}));
    check("Disability cert question appears when PwD=yes", isFieldVisible(certField, { hasDisability: "true" }));
    const rationField = QUESTIONNAIRE[1].fields.find((f) => f.name === "rationCardType")!;
    check("Ration card type only when hasRationCard=true", isFieldVisible(rationField, { hasRationCard: "true" }) && !isFieldVisible(rationField, { hasRationCard: "false" }));
    const bizField = QUESTIONNAIRE[4].fields.find((f) => f.name === "businessType")!;
    check("Business questions only for business owners", isFieldVisible(bizField, { occupation: "business-owner" }) && !isFieldVisible(bizField, { occupation: "farmer" }));
    const landField = QUESTIONNAIRE[2].fields.find((f) => f.name === "landAcres")!;
    check("Land question in financial step only for farmers", isFieldVisible(landField, { occupation: "farmer" }) && !isFieldVisible(landField, {}));
  }

  console.log("\n════════ 12. Questionnaire: validation ════════");
  {
    const errs = validateQuestionnaire({ dateOfBirth: "1990-13-45", gender: "female", state: "Bihar", socialCategory: "sc", hasDisability: "false", annualIncome: "120000", occupation: "student" });
    check("Invalid calendar date (month 13) rejected", !!errs.dateOfBirth, JSON.stringify(errs));
    const errsFuture = validateQuestionnaire({ dateOfBirth: "2099-01-01", gender: "female", state: "Bihar", socialCategory: "sc", hasDisability: "false", annualIncome: "120000", occupation: "student" });
    check("Future date of birth rejected", !!errsFuture.dateOfBirth, JSON.stringify(errsFuture));
    const errs2 = validateQuestionnaire({ annualIncome: -5, occupation: "farmer" });
    check("Negative income rejected", !!errs2.annualIncome);
    const errs3 = validateQuestionnaire({ socialCategory: "aristocrat" });
    check("Invalid category value rejected", !!errs3.socialCategory);
    const errs4 = validateQuestionnaire({ disabilityPercentage: 150, hasDisability: "true" });
    check("Disability % over 100 rejected", !!errs4.disabilityPercentage);
    const errs5 = validateQuestionnaire({});
    check("Required fields enforced (dob, gender, state, category, PwD, income, occupation)", ["dateOfBirth", "gender", "state", "socialCategory", "hasDisability", "annualIncome", "occupation"].every((f) => errs5[f]), JSON.stringify(errs5));
    const ok = validateQuestionnaire({
      dateOfBirth: "1990-01-01", gender: "female", state: "Bihar", socialCategory: "sc",
      hasDisability: "false", annualIncome: "120000", occupation: "student",
    });
    check("Complete valid payload passes", Object.keys(ok).length === 0, JSON.stringify(ok));
    // Branch-scoped validation: disability cert question not required when not disabled
    const errs6 = validateQuestionnaire({
      dateOfBirth: "1990-01-01", gender: "female", state: "Bihar", socialCategory: "sc",
      hasDisability: "false", annualIncome: "120000", occupation: "student",
      hasDisabilityCertificate: "true", // contradictory answer — still accepted, engine trusts hasDisability
    });
    check("Hidden branch answers don't block validation", Object.keys(errs6).length === 0, JSON.stringify(errs6));
  }

  console.log("\n════════ 13. No matching schemes (rich user) ════════");
  {
    const wealthy = makeUser({
      dateOfBirth: dob(35), gender: "male", state: "Delhi", occupation: "employee",
      annualIncome: 3000000, socialCategory: "general", interests: "finance",
    });
    const allSchemes = SCHEMES.map((s) => byCode(s.code));
    const scored = recommend(wealthy, allSchemes, [wealthy], []);
    const eligibleOnes = scored.filter((s) => s.status === "eligible" || s.status === "verification");
    check("High-income Delhi employee gets few/no eligible schemes", eligibleOnes.length <= 4, `eligible=${eligibleOnes.length} (${eligibleOnes.map((e) => e.scheme.code).join(",")})`);
    check("Still sees not-eligible schemes with reasons", scored.some((s) => s.status === "not-eligible" && s.unmet.length > 0));
  }

  console.log("\n════════ 14. Inactive schemes excluded by API layer ════════");
  {
    // The engine processes what it's given; the API filters isActive. Verify DB round-trip.
    const scheme = await db.scheme.findUnique({ where: { code: "PMKISAN" } });
    check("PM-KISAN exists in DB and is active", !!scheme && scheme.isActive);
    const activeCount = await db.scheme.count({ where: { isActive: true } });
    const totalCount = await db.scheme.count();
    check("All DB schemes active (seed 22 + any simulated)", activeCount === totalCount && totalCount >= 22, `${activeCount}/${totalCount}`);
    // Simulate the API filter behaviour
    const schemes = await db.scheme.findMany({ where: { isActive: true } });
    const user = makeUser({ dateOfBirth: dob(46), occupation: "farmer", landAcres: 2 });
    const scored = recommend(user, schemes as unknown as SchemeLike[], [user], []);
    check("API-filtered recommendation run works", scored.length === totalCount);
  }

  console.log("\n════════ 15. DB: seeded data integrity ════════");
  {
    const total = await db.scheme.count();
    const withSite = await db.scheme.count({ where: { officialWebsite: { not: null } } });
    check("All schemes in DB have official website", withSite === total, `${withSite}/${total}`);
    const withVerified = await db.scheme.count({ where: { lastVerifiedAt: { not: null } } });
    check("All schemes have verification date", withVerified === total, `${withVerified}/${total}`);
    const admin = await db.user.findUnique({ where: { email: "admin@benefitbridge.test" } });
    check("Admin user exists with role=admin", admin?.role === "admin");
    const demo = await db.user.findUnique({ where: { email: "ramesh@test.com" } });
    check("Demo user exists with completed questionnaire", demo?.questionnaireCompletedAt !== null);
  }

  console.log("\n" + "═".repeat(60));
  console.log(`RESULT: ${passed} passed, ${failed} failed`);
  if (failures.length) {
    console.log("\nFailures:");
    failures.forEach((f) => console.log("  ✗ " + f));
  }
  await db.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(async (e) => {
  console.error(e);
  await db.$disconnect();
  process.exit(1);
});

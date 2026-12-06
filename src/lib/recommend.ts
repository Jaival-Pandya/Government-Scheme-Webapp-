// BenefitBridge eligibility & recommendation engine.
//
// Layer 1 — Eligibility (deterministic, rule-based, explainable):
//   Every scheme's structured eligibility rules are checked against the user
//   profile. Each condition resolves to PASS / FAIL / UNKNOWN (missing data is
//   NEVER treated as satisfied) and the scheme gets one of four statuses:
//     eligible      — all mandatory conditions PASS
//     needs-info    — no FAILs, but at least one UNKNOWN (possibly eligible)
//     verification  — no FAILs and no UNKNOWNs, but the scheme carries special
//                     conditions/documents that require departmental checks
//     not-eligible  — at least one mandatory condition FAILs
//
// Layer 2 — Ranking (explainable score):
//   eligible > needs-info > verification > not-eligible, then by profile fit
//   (occupation/state/category/education/interest overlap), NOT by AI guesses.
//
// Layer 3 — Collaborative boost (unchanged concept from the previous engine):
//   users with similar profiles who actually applied to a scheme give it a
//   small score bump. With no comparable users, this layer contributes zero.
//
// Every result carries per-condition explanations ("why this matched") so the
// user can see exactly which rules passed, failed or need more information.

import type { Scheme } from "@prisma/client";

export type UserRow = {
  id: string;
  name: string;
  dateOfBirth: Date | null;
  gender: string | null;
  state: string | null;
  district: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  annualIncome: number | null;
  socialCategory: string | null;
  landAcres: number | null;
  farmingActivity: string | null;
  hasDisability: boolean;
  hasDisabilityCertificate: boolean;
  disabilityPercentage: number | null;
  isBpl: boolean | null;
  hasRationCard: boolean | null;
  rationCardType: string | null;
  minorityCommunity: string | null;
  educationLevel: string | null;
  isStudying: boolean | null;
  courseName: string | null;
  institutionType: string | null;
  businessType: string | null;
  businessRegistered: string | null;
  interests: string | null;
};

export type ApplicationRow = { userId: string; schemeId: string };

export type ConditionResult = {
  label: string;
  status: "pass" | "fail" | "unknown";
  detail: string;
};

export type EligibilityStatus =
  | "eligible"
  | "needs-info"
  | "verification"
  | "not-eligible";

export type ScoredScheme = {
  scheme: Scheme;
  status: EligibilityStatus;
  score: number;
  eligible: boolean; // backwards-compatible: eligible || needs-info (old callers)
  reasons: string[];
  unmet: string[];
  missing: string[];
  conditions: ConditionResult[];
  needsDocs: string[]; // documents flagged for verification
  applied: boolean;
  saved: boolean;
};

const split = (v: string | null) =>
  v ? v.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : null;

function ageOf(dob: Date | null): number | null {
  if (!dob) return null;
  return Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000));
}

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

// ---------------- Layer 1: condition-by-condition eligibility ----------------

export function checkConditions(user: UserRow, s: Scheme): {
  conditions: ConditionResult[];
  needsDocs: string[];
} {
  const conditions: ConditionResult[] = [];
  const needsDocs: string[] = [];
  const age = ageOf(user.dateOfBirth);

  // Age
  if (s.minAge !== null || s.maxAge !== null) {
    if (age === null) {
      conditions.push({
        label: "Age",
        status: "unknown",
        detail: `Requires ${s.minAge !== null && s.maxAge !== null ? `${s.minAge}–${s.maxAge}` : s.minAge !== null ? `${s.minAge}+` : `up to ${s.maxAge}`} years — add your date of birth`,
      });
    } else if (s.minAge !== null && age < s.minAge) {
      conditions.push({ label: "Age", status: "fail", detail: `Minimum age is ${s.minAge}; you are ${age}` });
    } else if (s.maxAge !== null && age > s.maxAge) {
      conditions.push({ label: "Age", status: "fail", detail: `Maximum age is ${s.maxAge}; you are ${age}` });
    } else {
      conditions.push({ label: "Age", status: "pass", detail: `Your age (${age}) fits the requirement` });
    }
  }

  // Gender
  const sGenders = split(s.genders);
  if (sGenders) {
    if (!user.gender) {
      conditions.push({ label: "Gender", status: "unknown", detail: "Open to " + sGenders.join(" / ") + " — add your gender" });
    } else if (!sGenders.includes(user.gender)) {
      conditions.push({ label: "Gender", status: "fail", detail: `Open to ${sGenders.join(" / ")} applicants only` });
    } else {
      conditions.push({ label: "Gender", status: "pass", detail: "You meet the gender criterion" });
    }
  }

  // Social category
  const sCat = split(s.socialCategories);
  if (sCat) {
    if (!user.socialCategory) {
      conditions.push({ label: "Social category", status: "unknown", detail: `Reserved for ${sCat.map((c) => c.toUpperCase()).join(" / ")} — add your category` });
    } else if (!sCat.includes(user.socialCategory)) {
      conditions.push({ label: "Social category", status: "fail", detail: `Reserved for ${sCat.map((c) => c.toUpperCase()).join(" / ")} categories` });
    } else {
      conditions.push({ label: "Social category", status: "pass", detail: `Your ${user.socialCategory.toUpperCase()} category qualifies` });
    }
  }

  // Income
  if (s.maxIncome !== null) {
    if (user.annualIncome === null) {
      conditions.push({
        label: "Annual family income",
        status: "unknown",
        detail: `Income must be within ${inr(s.maxIncome)} — add your family income`,
      });
    } else if (user.annualIncome > s.maxIncome) {
      conditions.push({ label: "Annual family income", status: "fail", detail: `Income limit is ${inr(s.maxIncome)}; yours is ${inr(user.annualIncome)}` });
    } else {
      conditions.push({ label: "Annual family income", status: "pass", detail: `Your income is within the ${inr(s.maxIncome)} limit` });
    }
  }

  // Occupation
  const sOcc = split(s.occupations);
  if (sOcc) {
    if (!user.occupation) {
      conditions.push({ label: "Occupation", status: "unknown", detail: `Meant for ${sOcc.join(" / ")} — add your occupation` });
    } else if (!sOcc.includes(user.occupation)) {
      conditions.push({ label: "Occupation", status: "fail", detail: `Meant for ${sOcc.join(" / ")}` });
    } else {
      conditions.push({ label: "Occupation", status: "pass", detail: `You are a ${user.occupation}` });
    }
  }

  // State
  const sStates = split(s.states);
  if (sStates) {
    if (!user.state) {
      conditions.push({ label: "State", status: "unknown", detail: `Available only in ${sStates.join(", ")} — add your state` });
    } else if (!sStates.includes(user.state.toLowerCase())) {
      conditions.push({ label: "State", status: "fail", detail: `Available only in ${sStates.join(", ")}` });
    } else {
      conditions.push({ label: "State", status: "pass", detail: `You live in ${user.state}` });
    }
  }

  // Land holding
  if (s.minLandAcres !== null) {
    if (user.landAcres === null) {
      conditions.push({ label: "Farmland owned", status: "unknown", detail: `Needs at least ${s.minLandAcres} acres — add your land holding` });
    } else if (user.landAcres < s.minLandAcres) {
      conditions.push({ label: "Farmland owned", status: "fail", detail: `Needs at least ${s.minLandAcres} acres; you have ${user.landAcres}` });
    } else {
      conditions.push({ label: "Farmland owned", status: "pass", detail: `Your ${user.landAcres} acres meet the requirement` });
    }
  }

  // Disability
  if (s.requiresDisability) {
    if (!user.hasDisability && user.hasDisabilityCertificate) {
      conditions.push({ label: "Disability", status: "pass", detail: "You hold a disability certificate" });
    } else if (user.hasDisability) {
      if (user.hasDisabilityCertificate) {
        conditions.push({ label: "Disability", status: "pass", detail: "Disability certificate on record" });
      } else {
        conditions.push({ label: "Disability", status: "unknown", detail: "Certificate needed — a UDID/disability certificate is required at verification" });
        needsDocs.push("Disability certificate (UDID)");
      }
    } else {
      conditions.push({ label: "Disability", status: "fail", detail: "Requires a disability (UDID) certificate" });
    }
  }

  // Education level (education schemes expect students)
  if (s.categories.includes("education") && sOcc && sOcc.includes("student") && user.occupation === "student") {
    if (user.isStudying === true || user.isStudying === null) {
      conditions.push({
        label: "Enrolment",
        status: user.isStudying === true ? "pass" : "unknown",
        detail: user.isStudying === true ? "You are currently studying" : "Confirm you are currently enrolled (course details)",
      });
    }
  }

  return { conditions, needsDocs };
}

function statusOf(conditions: ConditionResult[], s: Scheme): EligibilityStatus {
  const hasFail = conditions.some((c) => c.status === "fail");
  if (hasFail) return "not-eligible";
  const hasUnknown = conditions.some((c) => c.status === "unknown");
  if (hasUnknown) return "needs-info";
  // All known conditions pass. Schemes whose selection depends on a
  // government-curated list or committee (SECC, Gram Sabha, welfare
  // committee) require departmental verification of that step.
  const ext = s as Scheme & { verificationRequired?: boolean };
  if (ext.verificationRequired) return "verification";
  return "eligible";
}

// ---------------- Layer 2: explainable ranking ----------------

function fitScore(user: UserRow, s: Scheme): number {
  const cats = split(s.categories) ?? [];
  const userInterests = split(user.interests) ?? [];
  let fit = 0;
  const overlap = userInterests.filter((i) => cats.includes(i));
  if (overlap.length) fit += Math.min(24, overlap.length * 8);
  if (user.occupation && split(s.occupations)?.includes(user.occupation)) fit += 20;
  if (user.state && split(s.states)?.includes(user.state.toLowerCase())) fit += 10;
  if (user.socialCategory && split(s.socialCategories)?.includes(user.socialCategory)) fit += 10;
  if (user.educationLevel && s.categories.includes("education")) fit += 6;
  return fit;
}

function baseScore(status: EligibilityStatus): number {
  switch (status) {
    case "eligible": return 60;
    case "needs-info": return 45;
    case "verification": return 52;
    case "not-eligible": return 12;
  }
}

// ---------------- Layer 3: collaborative boost ----------------

const occupationWeight = 0.3;
const stateWeight = 0.2;
const ageBandWeight = 0.15;
const incomeBandWeight = 0.15;
const categoryWeight = 0.1;

function ageBand(age: number | null): string {
  if (age === null) return "?";
  if (age < 25) return "youth";
  if (age < 40) return "adult";
  if (age < 60) return "middle";
  return "senior";
}
function incomeBand(income: number | null): string {
  if (income === null) return "?";
  if (income < 150000) return "low";
  if (income < 300000) return "lower-mid";
  if (income < 600000) return "mid";
  return "upper";
}

function userSimilarity(a: UserRow, b: UserRow): number {
  if (a.id === b.id) return 0;
  let sim = 0;
  if (a.occupation && b.occupation && a.occupation === b.occupation) sim += occupationWeight;
  if (a.state && b.state && a.state === b.state) sim += stateWeight;
  if (ageBand(ageOf(a.dateOfBirth)) === ageBand(ageOf(b.dateOfBirth)) && ageOf(a.dateOfBirth) !== null) sim += ageBandWeight;
  if (incomeBand(a.annualIncome) === incomeBand(b.annualIncome) && a.annualIncome !== null) sim += incomeBandWeight;
  if (a.socialCategory && b.socialCategory && a.socialCategory === b.socialCategory) sim += categoryWeight;
  return sim;
}

function collaborativeScores(user: UserRow, users: UserRow[], applications: ApplicationRow[]) {
  const sims = users.map((u) => ({ id: u.id, sim: userSimilarity(user, u) })).filter((x) => x.sim > 0);
  const totalSim = sims.reduce((acc, x) => acc + x.sim, 0);
  if (totalSim === 0) return new Map<string, number>();
  const perScheme = new Map<string, number>();
  for (const app of applications) {
    const sim = sims.find((s) => s.id === app.userId)?.sim;
    if (!sim) continue;
    perScheme.set(app.schemeId, (perScheme.get(app.schemeId) ?? 0) + sim);
  }
  const normalized = new Map<string, number>();
  for (const [schemeId, v] of perScheme) {
    normalized.set(schemeId, Math.min(100, (v / totalSim) * 100));
  }
  return normalized;
}

// ---------------- Main entry ----------------

export function recommend(
  user: UserRow,
  schemes: Scheme[],
  users: UserRow[],
  applications: ApplicationRow[],
  savedIds: string[] = []
): ScoredScheme[] {
  const appliedSet = new Set(applications.filter((a) => a.userId === user.id).map((a) => a.schemeId));
  const savedSet = new Set(savedIds);
  const collab = collaborativeScores(user, users, applications);

  const scored: ScoredScheme[] = schemes.map((s) => {
    const { conditions, needsDocs } = checkConditions(user, s);
    const status = statusOf(conditions, s);
    const eligible = status === "eligible" || status === "needs-info";

    const collabScore = collab.get(s.id) ?? 0;
    let final = baseScore(status) + fitScore(user, s);
    if (collabScore > 0) final = 0.85 * final + 0.15 * collabScore;
    if ((s as Scheme & { isNew?: boolean }).isNew) final += 4;
    final = Math.round(Math.max(0, Math.min(100, final)));

    const reasons = conditions.filter((c) => c.status === "pass").map((c) => c.detail);
    const unmet = conditions.filter((c) => c.status === "fail").map((c) => c.detail);
    const missing = conditions.filter((c) => c.status === "unknown").map((c) => c.detail);
    if (collabScore >= 12) reasons.push("Citizens with similar profiles applied recently");
    if ((s as Scheme & { isNew?: boolean }).isNew) reasons.push("Recently launched scheme");

    return {
      scheme: s,
      status,
      score: final,
      eligible,
      reasons: reasons.slice(0, 5),
      unmet,
      missing,
      conditions,
      needsDocs,
      applied: appliedSet.has(s.id),
      saved: savedSet.has(s.id),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

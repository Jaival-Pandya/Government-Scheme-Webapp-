// Multi-step eligibility questionnaire definition (shared by UI + server).
//
// Structure mirrors the project brief:
//   Step 1 Personal  (dob, gender, state, district, marital status)
//   Step 2 Social    (category, disability + certificate branch, minority,
//                     BPL, ration card + type branch)
//   Step 3 Financial (income, income range, land if farmer)
//   Step 4 Education (level, studying + course/institution branch)
//   Step 5 Occupation (single-select + per-occupation branch questions)
//
// visibleWhen: a question is rendered only when the condition on an earlier
// answer holds. required:false → optional, user may skip.
// Field names map 1:1 onto Prisma User columns (except agriDocuments, a
// client-only multiselect that is stored in interests for matching hints).

export type QuestionnaireField = {
  name: string;
  label: string;
  type: "text" | "number" | "select" | "boolean" | "date" | "multiselect";
  options?: { value: string; label: string }[];
  required: boolean;
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  step?: number;
  visibleWhen?: { field: string; equals?: string; in?: string[] };
  isBranch?: boolean; // shown only because a branch condition matched
};

export type QuestionnaireStep = {
  id: string;
  title: string;
  description: string;
  fields: QuestionnaireField[];
};

export const OCCUPATION_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "farmer", label: "Farmer" },
  { value: "employee", label: "Salaried employee" },
  { value: "business-owner", label: "Business owner" },
  { value: "unemployed", label: "Unemployed" },
  { value: "senior", label: "Senior citizen" },
  { value: "self-employed", label: "Self-employed / artisan" },
  { value: "homemaker", label: "Homemaker" },
  { value: "worker", label: "Daily-wage / gig worker" },
  { value: "other", label: "Other" },
];

export const SOCIAL_CATEGORY_OPTIONS = [
  { value: "general", label: "General" },
  { value: "obc", label: "OBC" },
  { value: "sc", label: "SC" },
  { value: "st", label: "ST" },
  { value: "ews", label: "EWS" },
];

export const EDUCATION_LEVELS = [
  { value: "below-primary", label: "Below primary" },
  { value: "primary", label: "Primary (class 1–5)" },
  { value: "middle", label: "Middle (class 6–8)" },
  { value: "matric", label: "Matric (class 10)" },
  { value: "intermediate", label: "Intermediate (class 12)" },
  { value: "diploma", label: "Diploma / ITI" },
  { value: "graduate", label: "Graduate" },
  { value: "postgraduate", label: "Postgraduate" },
];

export const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export const MARITAL_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "widowed", label: "Widowed" },
  { value: "divorced", label: "Divorced / separated" },
];

export const INCOME_RANGES = [
  { value: "below-1l", label: "Below ₹1 lakh" },
  { value: "1-2.5l", label: "₹1 – 2.5 lakh" },
  { value: "2.5-5l", label: "₹2.5 – 5 lakh" },
  { value: "5-8l", label: "₹5 – 8 lakh" },
  { value: "above-8l", label: "Above ₹8 lakh" },
];

export const RATION_CARD_TYPES = [
  { value: "apl", label: "APL (Above Poverty Line)" },
  { value: "bpl", label: "BPL (Below Poverty Line)" },
  { value: "aay", label: "AAY (Antyodaya Anna Yojana)" },
  { value: "phh", label: "PHH (Priority Household)" },
];

export const INSTITUTION_TYPES = [
  { value: "government", label: "Government school / college" },
  { value: "government-aided", label: "Government-aided" },
  { value: "private", label: "Private" },
  { value: "open-schooling", label: "Open schooling / distance" },
];

const DISABILITY_CERT_OPTIONS = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

const BOOL_OPTIONS = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export const QUESTIONNAIRE: QuestionnaireStep[] = [
  {
    id: "personal",
    title: "Personal information",
    description: "Basic details that most schemes ask for first.",
    fields: [
      { name: "dateOfBirth", label: "Date of birth", type: "date", required: true },
      {
        name: "gender",
        label: "Gender",
        type: "select",
        required: true,
        options: [
          { value: "female", label: "Female" },
          { value: "male", label: "Male" },
          { value: "other", label: "Other" },
        ],
      },
      { name: "state", label: "State", type: "select", required: true, options: STATES.map((s) => ({ value: s, label: s })) },
      { name: "district", label: "District", type: "text", required: false, placeholder: "e.g. Indore", help: "Optional — helps with state-specific schemes." },
      { name: "maritalStatus", label: "Marital status", type: "select", required: false, options: MARITAL_OPTIONS },
    ],
  },
  {
    id: "social",
    title: "Social information",
    description: "Category and card details used by welfare schemes.",
    fields: [
      { name: "socialCategory", label: "Social category", type: "select", required: true, options: SOCIAL_CATEGORY_OPTIONS },
      { name: "hasDisability", label: "Person with disability", type: "boolean", required: true, help: "Affects disability-specific schemes and scholarships." },
      {
        name: "hasDisabilityCertificate",
        label: "Do you hold a disability (UDID) certificate?",
        type: "select",
        options: DISABILITY_CERT_OPTIONS,
        required: false,
        visibleWhen: { field: "hasDisability", equals: "true" },
        isBranch: true,
        help: "Many schemes require the certificate at verification.",
      },
      {
        name: "disabilityPercentage",
        label: "Disability percentage (if certified)",
        type: "number",
        required: false,
        min: 0,
        max: 100,
        visibleWhen: { field: "hasDisability", equals: "true" },
        isBranch: true,
        help: "Benchmark disability is 40% or more.",
      },
      {
        name: "minorityCommunity",
        label: "Belong to a minority community?",
        type: "select",
        required: false,
        options: [
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
          { value: "prefer-not", label: "Prefer not to say" },
        ],
      },
      { name: "isBpl", label: "BPL cardholder", type: "boolean", required: false },
      { name: "hasRationCard", label: "Have a ration card?", type: "boolean", required: false },
      {
        name: "rationCardType",
        label: "Ration card category",
        type: "select",
        required: false,
        options: RATION_CARD_TYPES,
        visibleWhen: { field: "hasRationCard", equals: "true" },
        isBranch: true,
      },
    ],
  },
  {
    id: "financial",
    title: "Financial information",
    description: "Income decides most welfare-scheme eligibility.",
    fields: [
      {
        name: "annualIncome",
        label: "Annual family income (₹)",
        type: "number",
        required: true,
        min: 0,
        step: 1000,
        placeholder: "e.g. 180000",
        help: "Total income of all earning family members combined.",
      },
      { name: "incomeRange", label: "Income range (if exact figure unsure)", type: "select", required: false, options: INCOME_RANGES },
      {
        name: "landAcres",
        label: "Agricultural land owned (acres)",
        type: "number",
        required: false,
        min: 0,
        step: 0.1,
        placeholder: "e.g. 1.5",
        visibleWhen: { field: "occupation", in: ["farmer"] },
        isBranch: true,
        help: "Needed for PM-KISAN, Fasal Bima and other farm schemes.",
      },
    ],
  },
  {
    id: "education",
    title: "Education information",
    description: "Education level and current studies decide scholarships.",
    fields: [
      { name: "educationLevel", label: "Highest education level", type: "select", required: false, options: EDUCATION_LEVELS },
      { name: "isStudying", label: "Currently studying?", type: "boolean", required: false },
      {
        name: "courseName",
        label: "Current course / qualification",
        type: "text",
        required: false,
        placeholder: "e.g. B.Sc Agriculture, class 10, Tailoring ITI",
        visibleWhen: { field: "isStudying", equals: "true" },
        isBranch: true,
      },
      {
        name: "institutionType",
        label: "Institution type",
        type: "select",
        required: false,
        options: INSTITUTION_TYPES,
        visibleWhen: { field: "isStudying", equals: "true" },
        isBranch: true,
      },
    ],
  },
  {
    id: "occupation",
    title: "Occupation",
    description: "Your work situation — unlocks occupation-specific schemes.",
    fields: [
      { name: "occupation", label: "Occupation", type: "select", required: true, options: OCCUPATION_OPTIONS },
      // ---- Student branch (course/level/institution captured in Step 4) ----
      {
        name: "scholarshipInterest",
        label: "Interested in scholarships?",
        type: "select",
        required: false,
        options: BOOL_OPTIONS,
        visibleWhen: { field: "occupation", equals: "student" },
        isBranch: true,
        help: "Adds education schemes to your recommendations.",
      },
      // ---- Farmer branch ----
      {
        name: "landAcres",
        label: "Landholding size (acres)",
        type: "number",
        required: false,
        min: 0,
        step: 0.1,
        placeholder: "e.g. 2.5",
        visibleWhen: { field: "occupation", equals: "farmer" },
        isBranch: true,
      },
      {
        name: "farmingActivity",
        label: "Main farming activity",
        type: "select",
        required: false,
        options: [
          { value: "crop", label: "Crop cultivation" },
          { value: "dairy", label: "Dairy" },
          { value: "fisheries", label: "Fisheries" },
          { value: "poultry", label: "Poultry" },
          { value: "horticulture", label: "Horticulture" },
          { value: "other", label: "Other" },
        ],
        visibleWhen: { field: "occupation", equals: "farmer" },
        isBranch: true,
      },
      {
        name: "agriDocuments",
        label: "Agricultural documents you hold",
        type: "multiselect",
        required: false,
        options: [
          { value: "land-record", label: "Land record (Khatauni/7-12)" },
          { value: "kisan-credit-card", label: "Kisan Credit Card" },
          { value: "crop-insurance", label: "Crop insurance policy" },
          { value: "none", label: "None of these" },
        ],
        visibleWhen: { field: "occupation", equals: "farmer" },
        isBranch: true,
      },
      // ---- Business owner branch ----
      {
        name: "businessType",
        label: "Business type",
        type: "select",
        required: false,
        options: [
          { value: "manufacturing", label: "Manufacturing" },
          { value: "trading", label: "Trading / retail shop" },
          { value: "services", label: "Services" },
          { value: "artisan", label: "Artisan / handicrafts" },
          { value: "food", label: "Food processing" },
          { value: "other", label: "Other" },
        ],
        visibleWhen: { field: "occupation", equals: "business-owner" },
        isBranch: true,
      },
      {
        name: "businessRegistered",
        label: "Business registration status",
        type: "select",
        required: false,
        options: [
          { value: "registered", label: "Registered (Udyam/GST/Shop&Est.)" },
          { value: "unregistered", label: "Unregistered" },
          { value: "in-process", label: "Registration in process" },
        ],
        visibleWhen: { field: "occupation", equals: "business-owner" },
        isBranch: true,
      },
      {
        name: "businessSize",
        label: "Business size (employees)",
        type: "select",
        required: false,
        options: [
          { value: "solo", label: "Just me" },
          { value: "2-9", label: "2–9" },
          { value: "10+", label: "10 or more" },
        ],
        visibleWhen: { field: "occupation", equals: "business-owner" },
        isBranch: true,
      },
    ],
  },
];

// Is a field currently visible given the answers so far?
export function isFieldVisible(field: QuestionnaireField, answers: Record<string, unknown>): boolean {
  if (!field.visibleWhen) return true;
  const val = answers[field.visibleWhen.field];
  if (field.visibleWhen.equals !== undefined) return String(val) === field.visibleWhen.equals;
  if (field.visibleWhen.in !== undefined) return field.visibleWhen.in.includes(String(val));
  return true;
}

// Server-side validation of a questionnaire payload: checks required fields
// are present and every value is within its declared domain. Returns a map of
// field → error message (empty = valid). Branch fields are only validated
// when their branch is active.
export function validateQuestionnaire(answers: Record<string, unknown>): Record<string, string> {
  const errors: Record<string, string> = {};

  const requiredChecks: { name: string; label: string; type: string }[] = [];
  for (const step of QUESTIONNAIRE) {
    for (const f of step.fields) {
      if (!isFieldVisible(f, answers)) continue;
      if (f.required) requiredChecks.push({ name: f.name, label: f.label, type: f.type });
    }
  }

  for (const check of requiredChecks) {
    const v = answers[check.name];
    if (v === undefined || v === null || v === "") {
      errors[check.name] = `${check.label} is required`;
    }
  }

  // Range / option checks for provided values
  for (const step of QUESTIONNAIRE) {
    for (const f of step.fields) {
      if (!isFieldVisible(f, answers)) continue;
      const v = answers[f.name];
      if (v === undefined || v === null || v === "") continue;

      if (f.type === "number") {
        const n = Number(v);
        if (Number.isNaN(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
          errors[f.name] = `${f.label} must be a number${f.min !== undefined && f.max !== undefined ? ` between ${f.min} and ${f.max}` : f.min !== undefined ? ` of at least ${f.min}` : ""}`;
        }
      }
      if (f.type === "select" && f.options && !f.options.some((o) => o.value === String(v))) {
        errors[f.name] = `Choose a valid option for ${f.label}`;
      }
      if (f.type === "date") {
        const raw = String(v);
        const dt = new Date(raw);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(dt.getTime()) || dt > new Date()) {
          errors[f.name] = `${f.label} must be a valid past date (YYYY-MM-DD)`;
        }
      }
    }
  }

  return errors;
}

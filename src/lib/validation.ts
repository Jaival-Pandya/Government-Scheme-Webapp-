import { z } from "zod";

// Shared primitives — every string is length-capped so a hostile client can
// never make us store megabytes in a single field.
const capped = (max: number) => z.string().trim().min(1).max(max);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(5)
  .max(254)
  .regex(/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i, "Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .refine((p) => /[a-zA-Z]/.test(p) && /[0-9]/.test(p) || (/[a-zA-Z]/.test(p) && /[^a-zA-Z0-9]/.test(p)), {
    message: "Password must mix letters with a number or symbol",
  });

export const registerSchema = z.object({
  name: capped(100),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{0,15}$/, "Enter a valid mobile number")
    .optional()
    .default(""),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

const GENDERS = ["male", "female", "other"];
const OCCUPATIONS = ["farmer", "student", "employee", "business-owner", "unemployed", "senior", "self-employed", "homemaker", "worker", "other"];
const SOCIAL_CATEGORIES = ["general", "obc", "sc", "st", "ews"];
const MARITAL = ["single", "married", "widowed", "divorced"];
const INCOME_RANGES = ["below-1l", "1-2.5l", "2.5-5l", "5-8l", "above-8l"];
const RATION_TYPES = ["apl", "bpl", "aay", "phh"];
const MINORITY = ["yes", "no", "prefer-not"];
const EDU_LEVELS = ["below-primary", "primary", "middle", "matric", "intermediate", "diploma", "graduate", "postgraduate"];
const INSTITUTIONS = ["government", "government-aided", "private", "open-schooling"];
const FARMING = ["crop", "dairy", "fisheries", "poultry", "horticulture", "other"];
const BUSINESS_TYPES = ["manufacturing", "trading", "services", "artisan", "food", "other"];
const BUSINESS_REG = ["registered", "unregistered", "in-process"];
const INTEREST_SET = [
  "agriculture", "health", "housing", "education",
  "finance", "women", "employment", "senior", "business", "children",
];
const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand", "Karnataka",
  "Kerala", "Ladakh", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export const profileSchema = z
  .object({
    name: capped(100).optional(),
    phone: z.string().trim().regex(/^[0-9+\-\s]{0,15}$/).optional(),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
      .refine((d) => {
        const dt = new Date(d);
        return !Number.isNaN(dt.getTime()) && dt.getFullYear() > 1900 && dt < new Date();
      }, "Enter a valid date of birth")
      .nullable()
      .optional(),
    gender: z.enum(GENDERS as [string, ...string[]]).optional(),
    state: z.enum(STATES as [string, ...string[]]).optional(),
    district: z.string().trim().max(60).optional(),
    maritalStatus: z.enum(MARITAL as [string, ...string[]]).optional(),
    occupation: z.enum(OCCUPATIONS as [string, ...string[]]).optional(),
    annualIncome: z.number().int().min(0).max(100_000_000).nullable().optional(),
    incomeRange: z.enum(INCOME_RANGES as [string, ...string[]]).optional(),
    socialCategory: z.enum(SOCIAL_CATEGORIES as [string, ...string[]]).optional(),
    landAcres: z.number().min(0).max(10_000).nullable().optional(),
    farmingActivity: z.enum(FARMING as [string, ...string[]]).optional(),
    hasDisability: z.boolean().optional(),
    hasDisabilityCertificate: z.boolean().optional(),
    disabilityPercentage: z.number().int().min(0).max(100).nullable().optional(),
    isBpl: z.boolean().nullable().optional(),
    hasRationCard: z.boolean().nullable().optional(),
    rationCardType: z.enum(RATION_TYPES as [string, ...string[]]).optional(),
    minorityCommunity: z.enum(MINORITY as [string, ...string[]]).optional(),
    educationLevel: z.enum(EDU_LEVELS as [string, ...string[]]).optional(),
    isStudying: z.boolean().nullable().optional(),
    courseName: z.string().trim().max(120).optional(),
    institutionType: z.enum(INSTITUTIONS as [string, ...string[]]).optional(),
    businessType: z.enum(BUSINESS_TYPES as [string, ...string[]]).optional(),
    businessRegistered: z.enum(BUSINESS_REG as [string, ...string[]]).optional(),
    questionnaireCompletedAt: z.string().datetime().optional(),
    interests: z.array(z.enum(INTEREST_SET as [string, ...string[]])).max(10).optional(),
  })
  .strip();

// Full questionnaire payload — accepts the new + legacy fields plus the
// questionnaire-derived extras (interest hints, branch answers).
export const questionnaireSchema = profileSchema;

export const applicationSchema = z.object({
  schemeId: z.string().min(10).max(64),
  formData: z.record(z.string(), z.union([z.string().max(500), z.number(), z.boolean(), z.null()])).optional(),
});

export const notificationPatchSchema = z.object({
  all: z.boolean().optional(),
  id: z.string().min(10).max(64).optional(),
});

export function firstZodError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Invalid input";
}

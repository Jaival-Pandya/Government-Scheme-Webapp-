export type PublicUser = {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  role: string;
  dateOfBirth: string | null;
  age: number | null;
  gender: string | null;
  state: string | null;
  district: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  annualIncome: number | null;
  incomeRange: string | null;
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
  questionnaireCompletedAt: string | null;
  interests: string[];
  profileCompleteness: number;
};

export type Scheme = {
  id: string;
  code: string;
  name: string;
  department: string;
  description: string;
  benefits: string;
  howToApply: string;
  documents: string;
  categories: string;
  minAge: number | null;
  maxAge: number | null;
  genders: string | null;
  occupations: string | null;
  maxIncome: number | null;
  socialCategories: string | null;
  states: string | null;
  minLandAcres: number | null;
  requiresDisability: boolean;
  governmentLevel: string;
  officialWebsite: string | null;
  applicationProcess: string | null;
  lastVerifiedAt: string | null;
  isNew: boolean;
  isActive: boolean;
};

export type ConditionResult = {
  label: string;
  status: "pass" | "fail" | "unknown";
  detail: string;
};

export type EligibilityStatus = "eligible" | "needs-info" | "verification" | "not-eligible";

export type Match = {
  scheme: Scheme;
  status: EligibilityStatus;
  score: number;
  eligible: boolean;
  reasons: string[];
  unmet: string[];
  missing: string[];
  conditions: ConditionResult[];
  needsDocs: string[];
  applied: boolean;
  saved: boolean;
};

export type NotificationItem = {
  id: string;
  schemeId: string | null;
  title: string;
  message: string;
  kind: string;
  read: boolean;
  createdAt: string;
};

export type ApplicationItem = {
  id: string;
  status: string;
  formData: Record<string, string>;
  createdAt: string;
  scheme: { id: string; name: string; department: string; benefits: string; categories: string };
};

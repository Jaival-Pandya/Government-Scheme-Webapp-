import {
  Sprout,
  HeartPulse,
  Home,
  GraduationCap,
  Wallet,
  Briefcase,
  Users,
  Baby,
  Landmark,
  Building2,
  type LucideIcon,
} from "lucide-react";

export type CategoryMeta = { key: string; label: string; icon: LucideIcon; chip: string };

export const CATEGORIES: CategoryMeta[] = [
  { key: "agriculture", label: "Agriculture", icon: Sprout, chip: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { key: "health", label: "Health", icon: HeartPulse, chip: "bg-rose-50 text-rose-700 border-rose-200" },
  { key: "housing", label: "Housing", icon: Home, chip: "bg-amber-50 text-amber-700 border-amber-200" },
  { key: "education", label: "Education", icon: GraduationCap, chip: "bg-violet-50 text-violet-700 border-violet-200" },
  { key: "finance", label: "Money & Pension", icon: Wallet, chip: "bg-teal-50 text-teal-700 border-teal-200" },
  { key: "employment", label: "Jobs & Skills", icon: Briefcase, chip: "bg-orange-50 text-orange-700 border-orange-200" },
  { key: "women", label: "Women", icon: Users, chip: "bg-pink-50 text-pink-700 border-pink-200" },
  { key: "business", label: "Business", icon: Building2, chip: "bg-lime-50 text-lime-700 border-lime-200" },
  { key: "senior", label: "Senior Citizens", icon: Landmark, chip: "bg-stone-100 text-stone-700 border-stone-300" },
  { key: "children", label: "Children", icon: Baby, chip: "bg-sky-50 text-sky-700 border-sky-200" },
];

export const categoryMeta = (key: string): CategoryMeta =>
  CATEGORIES.find((c) => c.key === key) ?? {
    key,
    label: key,
    icon: Landmark,
    chip: "bg-muted text-muted-foreground border-border",
  };

export const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export const OCCUPATION_LABELS: Record<string, string> = {
  farmer: "Farmer",
  student: "Student",
  worker: "Daily-wage / gig worker",
  "self-employed": "Self-employed / artisan",
  unemployed: "Looking for work",
  homemaker: "Homemaker",
  employee: "Salaried employee",
};

export const INR = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

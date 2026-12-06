import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/security";

export const SESSION_COOKIE = "bb_session";
const SESSION_DAYS = 30;

// ---- Password hashing (scrypt, salted; no plaintext ever stored) ----

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

// Constant used to equalize login timing when the email doesn't exist, so a
// missing account takes the same time as a wrong password (anti-enumeration).
const DUMMY_HASH = hashPassword("timing-equalizer-dummy");

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/** Always runs one scrypt verification — real or dummy — to flatten timing. */
export function verifyLoginPassword(password: string, stored: string | null): boolean {
  return verifyPassword(password, stored ?? DUMMY_HASH);
}

// ---- Sessions ----
// Only a SHA-256 hash of the session token is stored; the raw token lives
// solely in the user's httpOnly cookie. A DB leak therefore cannot be
// replayed as valid sessions.

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({ data: { token: sha256(token), userId, expiresAt } });
  // Opportunistic hygiene: drop expired rows occasionally (≤ ~1 request / min).
  if (Math.random() < 0.02) {
    await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
  }
  return { token, expiresAt };
}

export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { token: sha256(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({ where: { token: sha256(token) } });
  }
}

export function sessionCookieOptions(token: string, expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: true,
    path: "/",
    maxAge: Math.max(1, Math.floor((expiresAt.getTime() - Date.now()) / 1000)),
  } as const;
}

export function setSessionCookie(res: NextResponse, token: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(token, expiresAt));
}

// Public shape returned to the client — never expose passwordHash.
export function publicUser(u: {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  role: string;
  dateOfBirth: Date | null;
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
  questionnaireCompletedAt: Date | null;
  interests: string | null;
}) {
  const dob = u.dateOfBirth ? u.dateOfBirth.toISOString().slice(0, 10) : null;
  const age = u.dateOfBirth ? Math.floor((Date.now() - u.dateOfBirth.getTime()) / (365.25 * 24 * 3600 * 1000)) : null;
  const profileFields = [dob, u.gender, u.state, u.occupation, u.annualIncome !== null, u.socialCategory, u.interests];
  const completeness = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);
  return {
    id: u.id,
    email: u.email,
    phone: u.phone,
    name: u.name,
    role: u.role,
    dateOfBirth: dob,
    age,
    gender: u.gender,
    state: u.state,
    district: u.district,
    maritalStatus: u.maritalStatus,
    occupation: u.occupation,
    annualIncome: u.annualIncome,
    incomeRange: u.incomeRange,
    socialCategory: u.socialCategory,
    landAcres: u.landAcres,
    farmingActivity: u.farmingActivity,
    hasDisability: u.hasDisability,
    hasDisabilityCertificate: u.hasDisabilityCertificate,
    disabilityPercentage: u.disabilityPercentage,
    isBpl: u.isBpl,
    hasRationCard: u.hasRationCard,
    rationCardType: u.rationCardType,
    minorityCommunity: u.minorityCommunity,
    educationLevel: u.educationLevel,
    isStudying: u.isStudying,
    courseName: u.courseName,
    institutionType: u.institutionType,
    businessType: u.businessType,
    businessRegistered: u.businessRegistered,
    questionnaireCompletedAt: u.questionnaireCompletedAt ? u.questionnaireCompletedAt.toISOString() : null,
    interests: u.interests ? u.interests.split(",").filter(Boolean) : [],
    profileCompleteness: completeness,
  };
}

export type PublicUser = ReturnType<typeof publicUser>;

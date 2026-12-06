import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, publicUser } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitedResponse, readJson, SECURITY_LIMITS } from "@/lib/security";
import { profileSchema, firstZodError } from "@/lib/validation";

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const ip = getClientIp(req);
  if (!rateLimit("profile", ip, SECURITY_LIMITS.mutationsPerMin, 60_000)) {
    return rateLimitedResponse(60);
  }
  try {
    const body = await readJson<unknown>(req);
    if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
    }
    const b = parsed.data;

    // Strict whitelist of updatable fields — anything else in the payload is
    // ignored, so `role`, `email`, `id`... can never be tampered with.
    const data: Record<string, unknown> = {};
    if (b.name !== undefined) data.name = b.name;
    if (b.phone !== undefined) data.phone = b.phone || null;
    if (b.dateOfBirth !== undefined) data.dateOfBirth = b.dateOfBirth ? new Date(b.dateOfBirth) : null;
    if (b.gender !== undefined) data.gender = b.gender || null;
    if (b.state !== undefined) data.state = b.state || null;
    if (b.district !== undefined) data.district = b.district || null;
    if (b.maritalStatus !== undefined) data.maritalStatus = b.maritalStatus || null;
    if (b.occupation !== undefined) data.occupation = b.occupation || null;
    if (b.annualIncome !== undefined) data.annualIncome = b.annualIncome;
    if (b.incomeRange !== undefined) data.incomeRange = b.incomeRange || null;
    if (b.socialCategory !== undefined) data.socialCategory = b.socialCategory || null;
    if (b.landAcres !== undefined) data.landAcres = b.landAcres;
    if (b.farmingActivity !== undefined) data.farmingActivity = b.farmingActivity || null;
    if (b.hasDisability !== undefined) data.hasDisability = b.hasDisability;
    if (b.hasDisabilityCertificate !== undefined) data.hasDisabilityCertificate = b.hasDisabilityCertificate;
    if (b.disabilityPercentage !== undefined) data.disabilityPercentage = b.disabilityPercentage;
    if (b.isBpl !== undefined) data.isBpl = b.isBpl;
    if (b.hasRationCard !== undefined) data.hasRationCard = b.hasRationCard;
    if (b.rationCardType !== undefined) data.rationCardType = b.rationCardType || null;
    if (b.minorityCommunity !== undefined) data.minorityCommunity = b.minorityCommunity || null;
    if (b.educationLevel !== undefined) data.educationLevel = b.educationLevel || null;
    if (b.isStudying !== undefined) data.isStudying = b.isStudying;
    if (b.courseName !== undefined) data.courseName = b.courseName || null;
    if (b.institutionType !== undefined) data.institutionType = b.institutionType || null;
    if (b.businessType !== undefined) data.businessType = b.businessType || null;
    if (b.businessRegistered !== undefined) data.businessRegistered = b.businessRegistered || null;
    if (b.questionnaireCompletedAt !== undefined) data.questionnaireCompletedAt = b.questionnaireCompletedAt ? new Date(b.questionnaireCompletedAt) : null;
    if (b.interests !== undefined) data.interests = b.interests.join(",");

    const updated = await db.user.update({ where: { id: user.id }, data });
    return NextResponse.json({ user: publicUser(updated) });
  } catch (e) {
    console.error("profile update error", e);
    return NextResponse.json({ error: "Could not save your profile." }, { status: 500 });
  }
}

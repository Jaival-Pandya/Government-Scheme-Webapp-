import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitedResponse, readJson, SECURITY_LIMITS } from "@/lib/security";
import { applicationSchema, firstZodError } from "@/lib/validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const applications = await db.application.findMany({
    where: { userId: user.id },
    include: { scheme: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    applications: applications.map((a) => ({
      id: a.id,
      status: a.status,
      formData: JSON.parse(a.formData),
      createdAt: a.createdAt,
      scheme: {
        id: a.scheme.id,
        name: a.scheme.name,
        department: a.scheme.department,
        benefits: a.scheme.benefits,
        categories: a.scheme.categories,
      },
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const ip = getClientIp(req);
  if (!rateLimit("apply", ip, SECURITY_LIMITS.mutationsPerMin, 60_000)) {
    return rateLimitedResponse(60);
  }
  try {
    const body = await readJson<unknown>(req);
    if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

    const parsed = applicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
    }
    const { schemeId, formData } = parsed.data;
    if (!formData || Object.keys(formData).length === 0) {
      return NextResponse.json({ error: "Application form data is required." }, { status: 400 });
    }
    if (Object.keys(formData).length > SECURITY_LIMITS.maxFormFields) {
      return NextResponse.json({ error: "Too many form fields." }, { status: 400 });
    }

    const scheme = await db.scheme.findUnique({ where: { id: schemeId } });
    if (!scheme) return NextResponse.json({ error: "Scheme not found" }, { status: 404 });

    const existing = await db.application.findUnique({
      where: { userId_schemeId: { userId: user.id, schemeId } },
    });
    if (existing) {
      return NextResponse.json({ error: "You have already applied to this scheme." }, { status: 409 });
    }

    const application = await db.application.create({
      data: {
        userId: user.id,
        schemeId,
        formData: JSON.stringify(formData),
        status: "submitted",
      },
    });

    await db.notification.create({
      data: {
        userId: user.id,
        schemeId,
        kind: "status",
        title: "Application submitted",
        message: `Your application for ${scheme.name} has been submitted successfully and is now under review.`,
      },
    });

    return NextResponse.json({ application: { id: application.id, status: application.status } });
  } catch (e) {
    console.error("application error", e);
    return NextResponse.json({ error: "Could not submit the application." }, { status: 500 });
  }
}

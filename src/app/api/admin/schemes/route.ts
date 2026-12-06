import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitedResponse, readJson, SECURITY_LIMITS } from "@/lib/security";

// ---- helpers ----

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

const SCHEME_FIELDS = [
  "code", "name", "department", "description", "benefits", "howToApply", "documents",
  "categories", "minAge", "maxAge", "genders", "occupations", "maxIncome",
  "socialCategories", "states", "minLandAcres", "requiresDisability",
  "governmentLevel", "officialWebsite", "applicationProcess",
] as const;

type SchemePayload = Record<string, unknown>;

/** Whitelist + coerce an incoming scheme payload. Unknown keys are dropped. */
function sanitizeScheme(body: SchemePayload): { data: Record<string, unknown>; errors: string[] } {
  const errors: string[] = [];
  const data: Record<string, unknown> = {};

  const str = (v: unknown, max: number): string | null =>
    typeof v === "string" ? (v.trim().length > max ? null : v.trim()) : null;

  const strList = (v: unknown, max: number): string | null => {
    if (typeof v !== "string") return null;
    const cleaned = v.split(",").map((s) => s.trim()).filter(Boolean).join(",");
    return cleaned.length > max ? null : cleaned;
  };

  const num = (v: unknown, min: number, max: number): number | null => {
    const n = Number(v);
    if (v === null || v === "") return null;
    if (Number.isNaN(n) || n < min || n > max) return null;
    return n;
  };

  const bool = (v: unknown): boolean | null =>
    v === true || v === "true" ? true : v === false || v === "false" ? false : null;

  // Required text fields
  for (const key of ["code", "name", "department", "description", "benefits", "howToApply", "documents", "categories"] as const) {
    const v = str(body[key], 2000);
    if (!v) errors.push(`${key} is required`);
    else data[key] = v;
  }

  data.minAge = num(body.minAge, 0, 120);
  data.maxAge = num(body.maxAge, 0, 120);
  data.maxIncome = num(body.maxIncome, 0, 100_000_000);
  data.minLandAcres = num(body.minLandAcres, 0, 10_000);
  data.genders = body.genders ? strList(body.genders, 60) : null;
  data.occupations = body.occupations ? strList(body.occupations, 200) : null;
  data.socialCategories = body.socialCategories ? strList(body.socialCategories, 60) : null;
  data.states = body.states ? strList(body.states, 500) : null;
  const dis = bool(body.requiresDisability);
  data.requiresDisability = dis === true;
  data.governmentLevel = body.governmentLevel === "State" ? "State" : "Central";
  data.officialWebsite = body.officialWebsite ? str(body.officialWebsite, 300) : null;
  data.applicationProcess = body.applicationProcess ? str(body.applicationProcess, 4000) : null;

  return { data, errors };
}

async function logAudit(schemeId: string, adminEmail: string, action: string, changes: unknown) {
  await db.schemeAudit.create({
    data: {
      schemeId,
      adminEmail,
      action,
      changes: JSON.stringify(changes).slice(0, 8000),
    },
  });
}

// ---- GET /api/admin/schemes — list all (incl. inactive) + audit trail ----

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const [schemes, audit] = await Promise.all([
    db.scheme.findMany({ orderBy: { name: "asc" } }),
    db.schemeAudit.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { scheme: { select: { name: true } } } }),
  ]);
  return NextResponse.json({ schemes, audit });
}

// ---- POST /api/admin/schemes — create a scheme ----

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const ip = getClientIp(req);
  if (!rateLimit("admin-scheme", ip, SECURITY_LIMITS.mutationsPerMin, 60_000)) {
    return rateLimitedResponse(60);
  }
  try {
    const body = await readJson<SchemePayload>(req);
    if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    const { data, errors } = sanitizeScheme(body);
    if (errors.length) return NextResponse.json({ error: errors.join("; ") }, { status: 400 });

    const existing = await db.scheme.findUnique({ where: { code: String(data.code) } });
    if (existing) return NextResponse.json({ error: "A scheme with this code already exists." }, { status: 409 });

    const scheme = await db.scheme.create({
      data: { ...data, lastVerifiedAt: new Date(), isActive: body.isActive !== false } as Record<string, unknown> as Parameters<typeof db.scheme.create>[0]["data"],
    });
    await logAudit(scheme.id, admin.email, "create", { fields: Object.keys(data) });
    return NextResponse.json({ scheme });
  } catch (e) {
    console.error("admin create scheme error", e);
    return NextResponse.json({ error: "Could not create the scheme." }, { status: 500 });
  }
}

// ---- PATCH /api/admin/schemes — update / activate / deactivate / verify ----

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const ip = getClientIp(req);
  if (!rateLimit("admin-scheme", ip, SECURITY_LIMITS.mutationsPerMin, 60_000)) {
    return rateLimitedResponse(60);
  }
  try {
    const body = await readJson<SchemePayload & { id?: string; action?: string }>(req);
    if (!body?.id) return NextResponse.json({ error: "Scheme id is required." }, { status: 400 });

    const scheme = await db.scheme.findUnique({ where: { id: body.id } });
    if (!scheme) return NextResponse.json({ error: "Scheme not found." }, { status: 404 });

    // Simple actions
    if (body.action === "activate" || body.action === "deactivate") {
      const isActive = body.action === "activate";
      const updated = await db.scheme.update({ where: { id: scheme.id }, data: { isActive } });
      await logAudit(scheme.id, admin.email, body.action, { isActive });
      return NextResponse.json({ scheme: updated });
    }
    if (body.action === "verify") {
      const updated = await db.scheme.update({ where: { id: scheme.id }, data: { lastVerifiedAt: new Date() } });
      await logAudit(scheme.id, admin.email, "verify", { lastVerifiedAt: new Date().toISOString() });
      return NextResponse.json({ scheme: updated });
    }

    // Full edit
    const { data, errors } = sanitizeScheme(body);
    if (errors.length) return NextResponse.json({ error: errors.join("; ") }, { status: 400 });
    if (data.code !== scheme.code) {
      const dupe = await db.scheme.findUnique({ where: { code: String(data.code) } });
      if (dupe) return NextResponse.json({ error: "Another scheme already uses this code." }, { status: 409 });
    }
    const updated = await db.scheme.update({ where: { id: scheme.id }, data });
    const changed = Object.keys(data).filter((k) => (scheme as Record<string, unknown>)[k] !== (data as Record<string, unknown>)[k]);
    await logAudit(scheme.id, admin.email, "update", { changedFields: changed });
    return NextResponse.json({ scheme: updated });
  } catch (e) {
    console.error("admin update scheme error", e);
    return NextResponse.json({ error: "Could not update the scheme." }, { status: 500 });
  }
}

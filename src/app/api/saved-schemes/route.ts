import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitedResponse, readJson, SECURITY_LIMITS } from "@/lib/security";

// GET /api/saved — list the user's bookmarked schemes (with full scheme data)
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const saved = await db.savedScheme.findMany({
    where: { userId: user.id },
    include: { scheme: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ saved });
}

// POST /api/saved — toggle bookmark for a scheme { schemeId }
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const ip = getClientIp(req);
  if (!rateLimit("saved", ip, SECURITY_LIMITS.mutationsPerMin, 60_000)) {
    return rateLimitedResponse(60);
  }
  try {
    const body = await readJson<{ schemeId?: string }>(req);
    const schemeId = body?.schemeId;
    if (!schemeId || schemeId.length < 10 || schemeId.length > 64) {
      return NextResponse.json({ error: "Invalid scheme." }, { status: 400 });
    }
    const scheme = await db.scheme.findUnique({ where: { id: schemeId } });
    if (!scheme) return NextResponse.json({ error: "Scheme not found." }, { status: 404 });

    const existing = await db.savedScheme.findUnique({
      where: { userId_schemeId: { userId: user.id, schemeId } },
    });
    if (existing) {
      await db.savedScheme.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }
    await db.savedScheme.create({ data: { userId: user.id, schemeId } });
    return NextResponse.json({ saved: true });
  } catch (e) {
    console.error("saved-scheme error", e);
    return NextResponse.json({ error: "Could not update saved schemes." }, { status: 500 });
  }
}

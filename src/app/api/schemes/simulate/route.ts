import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recommend } from "@/lib/recommend";
import { NEW_SCHEME_POOL } from "@/lib/schemes-data";
import { getSessionUser } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitedResponse, SECURITY_LIMITS } from "@/lib/security";

// Demo endpoint: "launches" a new scheme, runs the ML matcher across every user
// with a profile, and pushes match notifications — mirrors what a background
// job would do in production whenever a new scheme is published.
// Rate-limited because it iterates all users × schemes per call.
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const ip = getClientIp(req);
  if (!rateLimit("simulate", ip, SECURITY_LIMITS.simulatePer10Sec, 10_000)) {
    return rateLimitedResponse(10);
  }
  try {
    // Pick the next pool entry that isn't already launched
    const launched = await db.scheme.findMany({ where: { code: { in: NEW_SCHEME_POOL.map((p) => p.code) } } });
    const launchedCodes = new Set(launched.map((l) => l.code));
    const next = NEW_SCHEME_POOL.find((p) => !launchedCodes.has(p.code)) ?? NEW_SCHEME_POOL[0];

    // lastVerifiedAt arrives as an ISO string from the seed-shaped pool —
    // Prisma needs a Date object.
    const { lastVerifiedAt, eligibilityNotes, verificationRequired, ...schemeFields } = next;
    const payload = {
      ...schemeFields,
      ...(lastVerifiedAt !== undefined ? { lastVerifiedAt: new Date(lastVerifiedAt) } : {}),
    };

    const scheme = await db.scheme.upsert({
      where: { code: next.code },
      update: { ...payload, isNew: true, isActive: true },
      create: { ...payload, isNew: true, isActive: true },
    });

    const [users, applications, schemes] = await Promise.all([
      db.user.findMany(),
      db.application.findMany({ select: { userId: true, schemeId: true } }),
      db.scheme.findMany({ where: { isActive: true } }),
    ]);

    let notified = 0;
    for (const user of users) {
      // Skip if this user already has a match notification for this scheme
      const already = await db.notification.findFirst({
        where: { userId: user.id, schemeId: scheme.id, kind: "match" },
      });
      if (already) continue;
      const scored = recommend(user, schemes, users, applications);
      const match = scored.find((s) => s.scheme.id === scheme.id);
      if (match && match.eligible && match.score >= 55) {
        await db.notification.create({
          data: {
            userId: user.id,
            schemeId: scheme.id,
            kind: "match",
            title: `New scheme matched: ${scheme.name}`,
            message: `A new scheme was just launched and our engine matched it to your profile with ${match.score}% confidence. ${scheme.benefits}`,
          },
        });
        notified++;
      }
    }

    return NextResponse.json({
      launched: scheme.name,
      usersNotified: notified,
      matchThreshold: 55,
    });
  } catch (e) {
    console.error("simulate-new-scheme error", e);
    return NextResponse.json({ error: "Could not launch the demo scheme." }, { status: 500 });
  }
}

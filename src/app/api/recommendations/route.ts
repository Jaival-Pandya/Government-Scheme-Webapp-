import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, publicUser } from "@/lib/auth";
import { recommend } from "@/lib/recommend";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const [schemes, users, applications, saved] = await Promise.all([
    db.scheme.findMany({ where: { isActive: true } }),
    db.user.findMany(),
    db.application.findMany({ select: { userId: true, schemeId: true } }),
    db.savedScheme.findMany({ where: { userId: user.id }, select: { schemeId: true } }),
  ]);

  const scored = recommend(user, schemes, users, applications, saved.map((s) => s.schemeId));
  return NextResponse.json({
    user: publicUser(user),
    matches: scored,
  });
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { readJson } from "@/lib/security";
import { notificationPatchSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const notifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({
    notifications,
    unread: notifications.filter((n) => !n.read).length,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const body = await readJson<unknown>(req);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  const parsed = notificationPatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { id, all } = parsed.data;
  if (all) {
    // Scoped to the signed-in user — one user can never mark another's mail.
    await db.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  } else if (id) {
    await db.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });
  }
  return NextResponse.json({ ok: true });
}

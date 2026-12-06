import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, createSession, setSessionCookie, publicUser } from "@/lib/auth";
import {
  getClientIp, rateLimit, rateLimitedResponse, readJson, isCommonPassword, SECURITY_LIMITS,
} from "@/lib/security";
import { registerSchema, firstZodError } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateLimit("register", ip, SECURITY_LIMITS.registerPerHour, 60 * 60_000)) {
    return rateLimitedResponse(3600);
  }
  try {
    const body = await readJson<unknown>(req);
    if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
    }
    const { name, email, phone, password } = parsed.data;

    if (isCommonPassword(password)) {
      return NextResponse.json(
        { error: "This password is too common. Please choose a stronger one." },
        { status: 400 }
      );
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists. Please sign in." }, { status: 409 });
    }
    const user = await db.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        passwordHash: hashPassword(password),
      },
    });
    const { token, expiresAt } = await createSession(user.id);
    const res = NextResponse.json({ user: publicUser(user) });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (e) {
    console.error("register error", e);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}

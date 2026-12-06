import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyLoginPassword, createSession, setSessionCookie, publicUser } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitedResponse, readJson, SECURITY_LIMITS } from "@/lib/security";
import { loginSchema, firstZodError } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateLimit("login", ip, SECURITY_LIMITS.loginAttemptsPer10Min, 10 * 60_000)) {
    return rateLimitedResponse(600);
  }
  try {
    const body = await readJson<unknown>(req);
    if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
    }
    const { email, password } = parsed.data;

    const user = await db.user.findUnique({ where: { email } });
    // Always run one full scrypt verification — real hash or dummy — so
    // response timing can't reveal which emails are registered.
    const passwordOk = verifyLoginPassword(password, user?.passwordHash ?? null);
    if (!user || !passwordOk) {
      return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
    }
    const { token, expiresAt } = await createSession(user.id);
    const res = NextResponse.json({ user: publicUser(user) });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (e) {
    console.error("login error", e);
    return NextResponse.json({ error: "Sign-in failed. Please try again." }, { status: 500 });
  }
}

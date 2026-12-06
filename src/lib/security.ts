import { createHash } from "crypto";
import { NextRequest } from "next/server";

// ---- Client IP extraction (behind the preview gateway proxy) ----

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

// ---- Rate limiting (fixed window, in-memory; single-instance deployment) ----

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

// Opportunistic sweep so the map never grows unbounded.
let lastSweep = 0;
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}

/**
 * Returns true if the request is allowed. Limits are per (action, client IP).
 * Examples: rateLimit(`login`, ip, 8, 10 * 60_000) → 8 attempts / 10 min.
 */
export function rateLimit(action: string, ip: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  sweep(now);
  const key = `${action}:${ip}`;
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

export function rateLimitedResponse(retryAfterSec: number) {
  return Response.json(
    { error: "Too many requests. Please wait a moment and try again." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}

// ---- Session token hashing (never store raw tokens in the DB) ----

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// ---- Request body guard: reject oversized JSON before parsing ----

export async function readJson<T>(req: NextRequest, maxBytes = 32_768): Promise<T | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

// ---- Weak password blocklist (top leaked passwords) ----

const COMMON_PASSWORDS = new Set([
  "password", "password1", "password123", "123456", "1234567", "12345678",
  "123456789", "1234567890", "qwerty", "qwerty123", "qwertyuiop", "abc123",
  "abcd1234", "letmein", "welcome", "welcome1", "admin", "admin123",
  "iloveyou", "monkey", "dragon", "sunshine", "princess", "football",
  "baseball", "master", "hello123", "freedom", "whatever", "trustno1",
  "india123", "bharat123", "ram123", "shyam123", "krishna", "sai ram",
  "rama123", "123123", "111111", "000000", "121212", "654321", "666666",
  "888888", "159753", "987654321", "1q2w3e4r", "zaq12wsx", "passw0rd",
]);

export function isCommonPassword(pw: string): boolean {
  return COMMON_PASSWORDS.has(pw.trim().toLowerCase());
}

// ---- Central security constants ----

export const SECURITY_LIMITS = {
  loginAttemptsPer10Min: 8,
  registerPerHour: 5,
  simulatePer10Sec: 2,
  mutationsPerMin: 60,
  maxBodyBytes: 32_768, // 32 KB — all our legitimate payloads are far smaller
  maxFormFields: 12,
  maxFormFieldLength: 500,
} as const;

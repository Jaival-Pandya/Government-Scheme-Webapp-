import { NextRequest, NextResponse } from "next/server";

// Security headers applied to every response.
// CSP note: 'unsafe-eval' is required by Next.js dev-mode HMR; production
// keeps 'unsafe-inline' for Next's inline hydration scripts and React style
// attributes — everything else (remote origins, object/media/frame loading)
// is denied.
const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://z-cdn.chatglm.cn",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );
  res.headers.set("X-XSS-Protection", "0"); // modern guidance: disable legacy auditor
  res.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains"
  );
  return res;
}

export const config = {
  matcher: [
    // All routes except Next's static assets
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};

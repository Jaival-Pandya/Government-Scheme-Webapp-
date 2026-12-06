# BenefitBridge — Security Controls

This document describes the security controls in place and how to audit them.
Every change to this app must keep the audit green.

## Quick audit

```bash
bun scripts/security-audit.mjs
```

Runs 18 checks (static code, dependencies, live HTTP probes) and writes a
dated PASS/FAIL report to `download/security/`. **All checks must pass before
any change ships.**

## Controls in place

| Area | Control | Where |
|------|---------|-------|
| Passwords | scrypt with per-user random salt, timing-safe compare; min 8 chars with letter+number/symbol mix; top-50 common-password blocklist | `src/lib/auth.ts`, `src/lib/validation.ts`, `src/lib/security.ts` |
| Sessions | 32-byte random token; only its SHA-256 hash is stored in the DB; cookie is `httpOnly`, `secure`, `sameSite=lax`, 30-day expiry; expired rows swept opportunistically | `src/lib/auth.ts` |
| Email enumeration | Login always runs one full scrypt verification (real or dummy hash) so timing cannot reveal registered emails; generic error message | `src/app/api/auth/login/route.ts` |
| Rate limiting | Per-IP fixed-window limiter: login 8/10 min, register 5/hour, mutations 60/min, scheme simulation 2/10 s | `src/lib/security.ts` |
| Input validation | Every API body is parsed with a zod schema; strings length-capped, enums whitelisted, dates format-checked; bodies over 32 KB rejected before parsing | `src/lib/validation.ts`, `src/lib/security.ts` (`readJson`) |
| Mass assignment | Profile updates accept a strict field whitelist only — `id`, `email`, `passwordHash` can never be touched via the API | `src/app/api/profile/route.ts` |
| IDOR | All user data queries (applications, notifications) are scoped to the session user | API routes |
| Security headers | CSP (self-only, no object/frame origins), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS | `src/middleware.ts` |
| XSS | React auto-escaping everywhere; no `dangerouslySetInnerHTML` in app code; CSP as second layer | — |
| SQL injection | Prisma parameterized queries only; injection payloads die at the zod email/format validators | — |
| Secrets | No credentials in source; DB credentials live in `.env` (never committed) | — |
| Dependencies | Unused packages removed (`next-auth`, `next-intl`, `recharts`, `@mdxeditor`, `react-syntax-highlighter`, `@reactuses/core`); known-vulnerable versions forced to patched releases via `resolutions` in `package.json`; production advisories tracked by the audit script | `package.json` |

## Rules for future changes

1. **New API route?** It must validate its body with a zod schema
   (`src/lib/validation.ts`) and, if it mutates anything, require
   `getSessionUser()` plus a `rateLimit(...)` call. The audit checks this.
2. **New dependency?** Run `bun audit --omit=dev`; if it flags a
   high/critical advisory that is actually production-reachable, either update
   the package, add a `resolutions` entry, or don't ship it.
3. **Never** store raw session tokens, never widen the profile field
   whitelist, never relax the CSP.
4. After any change, run `bun scripts/security-audit.mjs` and confirm
   **ALL CHECKS PASSED**.

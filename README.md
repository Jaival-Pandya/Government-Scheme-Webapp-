# BenefitBridge — Smart Government Scheme Discovery Platform

Government-scheme discovery web app with a **rule-based eligibility engine**: users complete a
multi-step questionnaire, and the platform deterministically matches them against a catalogue of
22 real central & state schemes, explaining exactly which conditions pass, fail or need more
information.

> **Disclaimer** — this is a demo build. Scheme data is catalogued from public ministry portals
> for demonstration; the official portals remain the authoritative source. Final eligibility is
> always determined by the concerned government department.

---

## Quick start

```bash
bun install                # install dependencies
npx prisma db push        # create/sync the SQLite database (db/custom.db)
npx prisma generate       # generate the Prisma client
npx tsx scripts/seed.ts   # seed 22 schemes + demo users
bun run dev               # start at http://localhost:3000
```

### Demo accounts

| Account | Email | Password | Purpose |
|---|---|---|---|
| Citizen (farmer) | `ramesh@test.com` | `secret123` | Full profile, PM-KISAN 100% match path |
| Citizen (student) | `sunita@test.com` | `testpass123` | SC student — scholarship matches |
| Admin | `admin@benefitbridge.test` | `admin1234` | Scheme administration dashboard |

### Run the test suite

```bash
npx tsx scripts/test-eligibility.ts   # 60 assertions: engine, boundaries, branching, DB
npx tsc --noEmit                      # type check
```

---

## Architecture

```
┌────────────────────────── Next.js 16 (App Router, TypeScript) ──────────────────────────┐
│                                                                                          │
│  UI (src/components/app)                                                                 │
│  ├── auth-screen.tsx        sign in / register                                          │
│  ├── questionnaire.tsx      ★ 5-step form, conditional branches, draft autosave          │
│  ├── dashboard.tsx          ★ tabs: For you / Browse / Saved / Applications / Profile    │
│  │                          ★   (+ Admin for role=admin)                                │
│  ├── scheme-card.tsx        ★ status badges (Eligible/Possibly/Verify/Not eligible)      │
│  ├── scheme-dialog.tsx      ★ per-condition explanation table, docs, process, save      │
│  ├── admin-tab.tsx          ★ scheme CRUD, verify, activate/deactivate, audit log       │
│  └── profile-tab.tsx, applications-tab.tsx, notifications-popover.tsx (unchanged)       │
│                                                                                          │
│  API routes (src/app/api)                                                                │
│  ├── recommendations/       ★ 4-status engine results + saved schemes                    │
│  ├── saved-schemes/         ★ POST toggle bookmark                                       │
│  ├── admin/schemes/         ★ GET list+audit · POST create · PATCH update/verify/toggle  │
│  ├── schemes/               ★ public catalogue, combined filters                         │
│  ├── schemes/simulate/      "ministry publishes scheme" demo (fixed for new fields)      │
│  ├── profile/               extended whitelist (all questionnaire fields)                │
│  └── auth/*, applications/, notifications/ (unchanged)                                   │
│                                                                                          │
│  Core libraries (src/lib)                                                                │
│  ├── recommend.ts           ★ rule-based eligibility engine + ranking + collab layer     │
│  ├── questionnaire.ts       ★ 5-step definition, branching rules, server validation      │
│  ├── schemes-data.ts        ★ 22 schemes: rules, official URLs, process, verified dates  │
│  ├── validation.ts          extended zod schemas (EWS, income ranges, branches…)         │
│  ├── auth.ts                scrypt passwords, hashed sessions, publicUser (+new fields)  │
│  └── security.ts, db.ts (unchanged)                                                      │
│                                                                                          │
│  Database (Prisma + SQLite)                                                              │
│  ├── User       ★ +role, district, marital, income range, BPL/ration, disability cert,  │
│  │               farming/business/education branch fields, questionnaireCompletedAt     │
│  ├── Scheme     ★ +governmentLevel, officialWebsite, applicationProcess, eligibility-   │
│  │               Notes, verificationRequired, lastVerifiedAt                            │
│  ├── SavedScheme ★ user ↔ scheme bookmarks                                              │
│  ├── SchemeAudit ★ admin change log (action, admin, changes, timestamp)                 │
│  └── Session, Application, Notification (unchanged)                                     │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

### Eligibility engine (deterministic, explainable)

Every scheme's structured rules (age, gender, category, income, occupation, state, land,
disability, enrolment) are checked against the user profile. Each condition resolves to
**pass / fail / unknown** — missing data is never treated as satisfied — and the scheme gets
one of four statuses:

| Status | Meaning | Dashboard section |
|---|---|---|
| `eligible` | All known mandatory conditions pass | A — Matching schemes |
| `needs-info` | No failures, but information is missing | B — Potential opportunities |
| `verification` | Conditions pass; selection depends on a govt list/committee (SECC, Gram Sabha) | B — Potential opportunities |
| `not-eligible` | At least one mandatory condition fails | C — Not eligible (collapsed) |

Section D (Recommended) ranks the eligible set by fit: eligibility + occupation + state +
education + interest overlap, with a small collaborative boost from similar users'
applications. No AI guesses — every score is explainable from the returned conditions.

### Data accuracy rules

1. Only real, publicly announced schemes (ministry portals / india.gov.in / myscheme.gov.in).
2. Every scheme stores its official website and `lastVerifiedAt`; schemes unverified for
   >180 days are flagged **"Review due"** in the admin dashboard.
3. `eligibilityNotes` records AND/OR rules and exceptions verbatim (e.g. PM-KISAN exclusions,
   PMMVY government-employee exclusion) and is shown to users rather than silently encoded.
4. `verificationRequired` marks list-based selection (PM-JAY/SECC, PMAY-G, NSAP-DIV, MP-LADLI,
   TN-MAGALIR, Awaas+) so those schemes are surfaced as "needs verification", never as a
   guaranteed match.
5. Every result carries: *"This is an automated check, not government approval."*

### Security (pre-existing, preserved)

- scrypt-salted password hashes; timing-equalized login
- session tokens stored as SHA-256 hashes; httpOnly cookies
- strict per-route zod validation + field whitelists (role/email/id tamper-proof)
- rate limiting on login/register/profile/simulate/admin mutations
- CSP + security headers via middleware; sensitive data never logged

---

## Test coverage (scripts/test-eligibility.ts — 60 assertions, all passing)

1. Full match (farmer → PM-KISAN, all conditions pass)
2. Single failed condition (income over limit, land under minimum)
3. Missing information → `needs-info`, never eligible
4. Social categories (SC passes PMS-SC, General fails, Stand-Up India OR-rule)
5. State-specific schemes (MP vs TN women's schemes)
6. Central vs State tagging; 22 schemes; official URLs; verification dates; process steps
7. Income boundaries (exactly at limit passes, +₹1 fails)
8. Age boundaries (exactly 18/40 pass, 17/41 fail)
9. Multiple conditions simultaneously (widow pension: gender + age + income)
10. Disability with/without certificate
11. Questionnaire branching (farmer/student/business/PwD/ration-card branches)
12. Validation (invalid calendar dates, future DOB, negative income, out-of-range %, required fields)
13. No matching schemes (high-income user, few matches + reasons shown)
14. Inactive schemes excluded by the API layer
15. Seeded data integrity (admin role, demo user, DB fields)

E2E verified in a real browser: sign-in, 5-step questionnaire with live branching, validation
blocking, dashboard sections, per-condition explanation dialog, bookmark save, browse filters
(search + status + state + gender + occupation + level + income + category), admin CRUD +
verify + deactivate + audit trail, notifications, simulate launch, 375px mobile layout with
zero horizontal overflow, no console errors.

---

## File summary

**Created (7)**
| File | Purpose |
|---|---|
| `src/lib/questionnaire.ts` | 5-step questionnaire definition, branching, validation (shared UI + server) |
| `src/components/app/questionnaire.tsx` | Multi-step form UI: progress, back/next, drafts, branching |
| `src/components/app/admin-tab.tsx` | Admin dashboard: CRUD, verify, activate/deactivate, audit log |
| `src/app/api/saved-schemes/route.ts` | Bookmark toggle API |
| `src/app/api/admin/schemes/route.ts` | Admin CRUD API with audit logging + role check |
| `scripts/test-eligibility.ts` | 60-assertion test suite |
| `db/custom.db` | SQLite database (regenerated on seed) |

**Modified (12)**
| File | Change |
|---|---|
| `prisma/schema.prisma` | +role, +20 profile fields, +6 scheme fields, +SavedScheme, +SchemeAudit |
| `src/lib/recommend.ts` | Rule-based 4-status engine, per-condition explanations, ranking |
| `src/lib/schemes-data.ts` | 22 schemes enriched: rules, official URLs, process steps, notes, flags |
| `src/lib/questionnaire.ts` (validation part) | — |
| `src/lib/validation.ts` | Extended profile schema: EWS, income ranges, branch fields |
| `src/lib/auth.ts` | publicUser exposes new fields + role |
| `src/app/api/profile/route.ts` | Whitelist accepts all questionnaire fields |
| `src/app/api/recommendations/route.ts` | Returns 4-status matches + saved state |
| `src/app/api/schemes/route.ts` | Combined filters (state/gender/occupation/level/income/category/search) |
| `src/app/api/schemes/simulate/route.ts` | Fixed lastVerifiedAt type for new scheme fields |
| `src/components/app/dashboard.tsx` | 4 result sections, Saved tab, Admin tab, questionnaire gate |
| `src/components/app/scheme-card.tsx` | Status badges, save button |
| `src/components/app/scheme-dialog.tsx` | Explanation table, process steps, official link, verified date, save |
| `src/components/app/types.ts` | New TS types (EligibilityStatus, ConditionResult, extended Scheme/PublicUser) |
| `scripts/seed.ts` | Seeds new fields + admin user |

**Untouched** — auth screen, notifications, applications tab, profile tab core, all ui/
primitives, security lib, middleware, layout.

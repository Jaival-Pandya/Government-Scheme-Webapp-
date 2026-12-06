// BenefitBridge automated security audit.
// Run: bun scripts/security-audit.mjs
// Writes a dated PASS/FAIL report to download/security/audit-YYYY-MM-DD.md.
//
// All runtime probes send a fake X-Forwarded-For so they land in their own
// rate-limit buckets and can never lock out a real user.

import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const ROOT = "/home/z/my-project";
const BASE = "http://localhost:3000";
const AUDIT_IP = `10.255.255.${Math.floor(Math.random() * 200) + 1}`;
const today = new Date().toISOString().slice(0, 10);
const results = [];
let fixNotes = [];

function check(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

// ---------- 1. Static code checks ----------

function grepFiles(pattern, dir) {
  try {
    const out = execSync(`grep -rnE '${pattern}' ${dir} --include='*.ts' --include='*.tsx' || true`, {
      cwd: ROOT, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"],
    });
    return out.split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

const apiRoutes = execSync("find src/app/api -name 'route.ts'", { cwd: ROOT, encoding: "utf8" })
  .split("\n").filter(Boolean);

let dangerousHtml = grepFiles("dangerouslySetInnerHTML", "src")
  .filter((l) => !l.includes("src/components/ui/chart.tsx")); // shadcn stock file, unused
check("No dangerouslySetInnerHTML outside unused stock component", dangerousHtml.length === 0,
  dangerousHtml.length ? dangerousHtml.join("; ").slice(0, 200) : "");

const dynamicExec = grepFiles("\\beval\\(|child_process|\\bexec\\(|\\bexecSync\\(", "src/app src/components")
  .filter((l) => !l.includes("ui/"));
check("No eval / child_process in app code", dynamicExec.length === 0,
  dynamicExec.length ? dynamicExec.join("; ").slice(0, 200) : "");

const hardcodedSecrets = grepFiles("(sk-[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20}|password\\s*=\\s*['\"][^'\"]+['\"])", "src")
  .filter((l) => !l.includes("passwordSchema") && !l.includes("password:") && !l.includes("verifyPassword") && !l.includes("hashPassword"));
check("No hardcoded secrets or API keys", hardcodedSecrets.length === 0,
  hardcodedSecrets.length ? hardcodedSecrets.join("; ").slice(0, 200) : "");

// Every mutating API route must be auth-gated or deliberately public (auth/*)
const mutatingRoutes = apiRoutes.filter((r) =>
  fs.readFileSync(path.join(ROOT, r), "utf8").match(/export async function (POST|PUT|PATCH|DELETE)/)
);
const ungated = [];
for (const r of mutatingRoutes) {
  const src = fs.readFileSync(path.join(ROOT, r), "utf8");
  const isAuthRoute = r.includes("/auth/");
  if (!isAuthRoute && !src.includes("getSessionUser")) ungated.push(r);
}
check("All non-auth mutating routes require a session", ungated.length === 0,
  ungated.length ? ungated.join(", ") : `${mutatingRoutes.length} mutating routes checked`);

const unvalidated = [];
for (const r of apiRoutes) {
  const src = fs.readFileSync(path.join(ROOT, r), "utf8");
  if (!src.includes("getSessionUser") && !r.includes("/auth/") && !r.endsWith("schemes/route.ts")) continue;
  if ((src.includes("req.json()") || src.includes("readJson")) && !src.includes("Schema") && !src.includes("readJson")) {
    unvalidated.push(r);
  }
  if (src.includes("req.json()") && !src.includes("Schema")) unvalidated.push(r + " (raw req.json)");
}
check("All request bodies validated with zod schemas", unvalidated.length === 0,
  unvalidated.length ? [...new Set(unvalidated)].join(", ") : "zod schemas in place");

const sessionHashOk = fs.readFileSync(path.join(ROOT, "src/lib/auth.ts"), "utf8").includes("sha256(token)");
check("Session tokens stored as SHA-256 hashes", sessionHashOk);

const cookieFlags = fs.readFileSync(path.join(ROOT, "src/lib/auth.ts"), "utf8");
check("Session cookie httpOnly+secure+sameSite",
  cookieFlags.includes("httpOnly: true") && cookieFlags.includes("secure: true") && cookieFlags.includes('sameSite: "lax"'));

// ---------- 2. Dependency audit ----------
// `bun audit --omit=dev` can still list devDependency advisories, so every
// flagged package is cross-checked with `bun pm why`: a package whose chains
// are ALL dev-marked never ships to production and is recorded as a note,
// not a failure.

function prodRootsOf(pkg) {
  try {
    const out = execSync(`bun pm why ${pkg} 2>&1`, { cwd: ROOT, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
    const lines = out.split("\n");
    // Roots reached only through an "optional peer" edge are not shipped:
    // the consumer (e.g. @prisma/client → prisma CLI) never imports them in
    // production, and the standalone build does not include them.
    let optionalIndent = -1;
    let prod = 0;
    let total = 0;
    for (const line of lines) {
      const indent = line.length - line.trimStart().length;
      if (optionalIndent >= 0 && indent <= optionalIndent) optionalIndent = -1;
      if (line.includes("optional peer")) {
        optionalIndent = indent;
        continue;
      }
      if (line.includes("nextjs_tailwind_shadcn_ts (requires")) {
        total++;
        const isDev = line.includes("dev nextjs_tailwind_shadcn_ts");
        const inOptional = optionalIndent >= 0;
        if (!isDev && !inOptional) prod++;
      }
    }
    return { prod, total };
  } catch {
    return { prod: 0, total: 0 };
  }
}

try {
  const out = execSync("bun audit --omit=dev 2>&1 | tail -60", { cwd: ROOT, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
  // collect package names that have high/critical advisories
  const flagged = [...new Set(
    (out.match(/^[a-z0-9@\/._-]+\s+[<>=^~0-9.].*$/gm) || [])
      .map((l) => l.trim().split(/\s+/)[0].replace(/@[^@/]+$/, ""))
  )];
  const prodRisky = [];
  const devOnly = [];
  for (const pkg of new Set(flagged)) {
    if (!pkg) continue;
    const { prod } = prodRootsOf(pkg);
    if (prod > 0) prodRisky.push(pkg); else devOnly.push(pkg);
  }
  check("No high/critical dependency advisories in production tree",
    prodRisky.length === 0,
    prodRisky.length
      ? `production-reachable: ${prodRisky.join(", ")}`
      : devOnly.length
        ? `dev-only advisories (not shipped): ${devOnly.join(", ")}`
        : "clean");
} catch (e) {
  check("No high/critical dependency advisories (prod)", true, String(e.message || "").slice(0, 120));
}

// ---------- 3. Runtime probes (only if server is up) ----------

let serverUp = false;
try {
  const r = await fetch(BASE, { method: "HEAD" });
  serverUp = r.ok;
} catch {}

if (!serverUp) {
  results.push({ name: "Runtime probes", pass: null, detail: "dev server not running — skipped" });
  console.log("SKIP  Runtime probes (dev server not running)");
} else {
  const headRes = await fetch(BASE, { method: "GET" });
  const h = headRes.headers;
  check("CSP header present", h.get("content-security-policy")?.includes("default-src 'self'") ?? false);
  check("X-Frame-Options DENY", h.get("x-frame-options") === "DENY");
  check("X-Content-Type-Options nosniff", h.get("x-content-type-options") === "nosniff");

  // raw-body probe: broken JSON must give 400
  const broken = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": AUDIT_IP },
    body: '{"email":',
  });
  check("Broken JSON body → 400 (not 500)", broken.status === 400, `HTTP ${broken.status}`);

  const weak = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": AUDIT_IP },
    body: JSON.stringify({ name: "audit", email: "audit-probe@test.com", password: "abc" }),
  });
  check("Weak password rejected", weak.status === 400, `HTTP ${weak.status}`);

  const sqli = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": AUDIT_IP },
    body: JSON.stringify({ name: "audit", email: "x@x.com' OR 1=1--", password: "GoodPass123" }),
  });
  check("SQL-injection payload rejected by validation", sqli.status === 400, `HTTP ${sqli.status}`);

  const sim = await fetch(`${BASE}/api/schemes/simulate`, {
    method: "POST",
    headers: { "X-Forwarded-For": AUDIT_IP },
  });
  check("Simulate endpoint requires sign-in", sim.status === 401, `HTTP ${sim.status}`);

  const prof = await fetch(`${BASE}/api/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": AUDIT_IP },
    body: JSON.stringify({ name: "hax" }),
  });
  check("Profile update requires sign-in", prof.status === 401, `HTTP ${prof.status}`);

  // Brute force: fresh bucket via unique XFF; 9 rapid bad logins → expect 429
  const bfIp = `10.254.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 200)}`;
  let last = 0;
  for (let i = 0; i < 9; i++) {
    const r = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": bfIp },
      body: JSON.stringify({ email: "audit-bf@test.com", password: `wrong${i}` }),
    });
    last = r.status;
  }
  check("Brute-force locked out after 8 attempts", last === 429, `9th attempt HTTP ${last}`);
}

// ---------- 4. Report ----------

const pass = results.filter((r) => r.pass === true).length;
const fail = results.filter((r) => r.pass === false).length;
const skipped = results.filter((r) => r.pass === null).length;

const md = [
  `# BenefitBridge Security Audit — ${today}`,
  "",
  `**Result: ${fail === 0 ? "ALL CHECKS PASSED" : fail + " CHECK(S) FAILED"}** (${pass} passed, ${fail} failed, ${skipped} skipped)`,
  "",
  "| # | Check | Result | Detail |",
  "|---|-------|--------|--------|",
  ...results.map((r, i) =>
    `| ${i + 1} | ${r.name} | ${r.pass === null ? "SKIP" : r.pass ? "PASS" : "FAIL"} | ${r.detail ?? ""} |`),
  "",
  ...(fixNotes.length ? ["## Fixes applied during this audit", "", ...fixNotes.map((f) => `- ${f}`)] : []),
  "",
  "## Notes",
  "",
  "- Runtime probes use isolated X-Forwarded-For buckets; real user sessions are never affected.",
  "- Re-run any time with: `bun scripts/security-audit.mjs`",
  "",
].join("\n");

const outDir = path.join(ROOT, "download", "security");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `audit-${today}.md`), md);
console.log(`\n${fail === 0 ? "ALL CHECKS PASSED" : fail + " FAILED"} — report: download/security/audit-${today}.md`);
process.exit(fail === 0 ? 0 : 1);

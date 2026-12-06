// BenefitBridge Security Audit & Hardening Report — English, testing-report
// structure (Template C), R1 cover with DM-1 palette, 3-section page numbering.
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, NumberFormat, AlignmentType, HeadingLevel,
  WidthType, BorderStyle, ShadingType, SectionType, TableOfContents,
  PageBreak, TableLayoutType,
} = require("docx");
const fs = require("fs");

// ---------- palette (DM-1 Deep Cyan, tech) ----------
const P = {
  bg: "162235",
  accent: "37DCF2",
  cover: { titleColor: "FFFFFF", subtitleColor: "B0B8C0", metaColor: "90989F", footerColor: "687078" },
  table: { headerBg: "1B6B7A", headerText: "FFFFFF", innerLine: "C8DDE2", surface: "EDF3F5" },
  headingColor: "0F2537",
  body: "000000",
  secondary: "5B6B7D",
};

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

// ---------- cover helpers (from design-system.md) ----------
function splitTitleLines(title, charsPerLine) {
  if (title.length <= charsPerLine) return [title];
  const breakAfter = new Set([..." \t-_/:,"]);
  const lines = [];
  let remaining = title;
  while (remaining.length > charsPerLine) {
    let breakAt = -1;
    for (let i = charsPerLine; i >= Math.floor(charsPerLine * 0.6); i--) {
      if (i < remaining.length && breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
    }
    if (breakAt === -1) {
      const limit = Math.min(remaining.length, Math.ceil(charsPerLine * 1.3));
      for (let i = charsPerLine + 1; i < limit; i++) {
        if (breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
      }
    }
    if (breakAt === -1) breakAt = charsPerLine;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trim();
  }
  if (remaining) lines.push(remaining);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) {
    const last = lines.pop();
    lines[lines.length - 1] += " " + last;
  }
  return lines;
}

function calcTitleLayout(title, maxWidthTwips, preferredPt = 40, minPt = 24) {
  // English chars are narrower than CJK: ~pt * 11 twips average
  const charWidth = (pt) => pt * 11;
  const charsPerLine = (pt) => Math.floor(maxWidthTwips / charWidth(pt));
  let titlePt = preferredPt;
  let lines;
  while (titlePt >= minPt) {
    const cpl = charsPerLine(titlePt);
    if (cpl < 2) { titlePt -= 2; continue; }
    lines = splitTitleLines(title, cpl);
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) {
    lines = splitTitleLines(title, charsPerLine(minPt));
    titlePt = minPt;
  }
  return { titlePt, titleLines: lines };
}

function calcCoverSpacing(params) {
  const {
    titleLineCount = 1, titlePt = 36, hasSubtitle = false,
    hasEnglishLabel = false, metaLineCount = 0,
    fixedHeight = 800, pageHeight = 16838,
  } = params;
  const SAFETY = 1200;
  const usableHeight = pageHeight - SAFETY;
  const titleHeight = titleLineCount * (titlePt * 23 + 200);
  const subtitleHeight = hasSubtitle ? (12 * 23 + 600) : 0;
  const englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = metaLineCount * (10 * 23 + 100);
  const implicitParaHeight = 3 * 300;
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + fixedHeight + implicitParaHeight;
  const remainingSpace = usableHeight - contentHeight;
  const safeRemaining = Math.max(remainingSpace, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(safeRemaining * 0.45);
  const rawBottom = Math.floor(safeRemaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  const midSpacing = Math.max(safeRemaining - topSpacing - bottomSpacing, 0);
  return { topSpacing, midSpacing, bottomSpacing };
}

// ---------- Recipe R1 cover ----------
function buildCoverR1(config) {
  const C = config.palette;
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR - 300;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 40, 24);
  const titleSize = titlePt * 2;
  const spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: (config.metaLines || []).length, fixedHeight: 400,
  });
  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: C.accent, space: 12 };
  const children = [];

  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));

  if (config.englishLabel) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.accent, space: 8 } },
      children: [new TextRun({
        text: config.englishLabel.split("").join("  "),
        size: 18, color: C.accent, font: { ascii: "Times New Roman" }, characterSpacing: 40,
      })],
    }));
  }

  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({
        text: titleLines[i], size: titleSize, bold: true,
        color: C.cover.titleColor, font: { ascii: "Arial", eastAsia: "SimHei" },
      })],
    }));
  }

  if (config.subtitle) {
    children.push(new Paragraph({
      indent: { left: padL }, spacing: { after: 800 },
      children: [new TextRun({
        text: config.subtitle, size: 24, color: C.cover.subtitleColor,
        font: { ascii: "Arial" },
      })],
    }));
  }

  for (const line of (config.metaLines || [])) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 24, color: C.cover.metaColor, font: { ascii: "Arial" } })],
    }));
  }

  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));

  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: config.footerLeft || "", size: 16, color: C.cover.footerColor, font: { ascii: "Arial" } }),
      new TextRun({ text: "                                        " }),
      new TextRun({ text: config.footerRight || "", size: 16, color: C.cover.footerColor, font: { ascii: "Arial" } }),
    ],
  }));

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: C.bg }, borders: noBorders,
        children,
      })],
    })],
  })];
}

// ---------- body builders (English document, Profile A formal) ----------
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({
      text, bold: true, size: 32, color: P.headingColor,
      font: { ascii: "Times New Roman", eastAsia: "SimHei" },
    })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120, line: 312 },
    children: [new TextRun({
      text, bold: true, size: 28, color: P.headingColor,
      font: { ascii: "Times New Roman", eastAsia: "SimHei" },
    })],
  });
}

function body(text, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 312, after: 120 },
    children: [new TextRun({
      text, size: 24, color: P.body, bold: !!opts.bold,
      font: { ascii: "Times New Roman" },
    })],
  });
}

function bodyRuns(runs) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 312, after: 120 },
    children: runs.map((r) => new TextRun({
      text: r.text, size: 24, bold: !!r.bold, color: r.color || P.body,
      font: { ascii: "Times New Roman" },
    })),
  });
}

function tableTitle(text) {
  return new Paragraph({
    keepNext: true,
    spacing: { before: 200, after: 100 },
    children: [new TextRun({ text, bold: true, size: 21, color: P.headingColor, font: { ascii: "Times New Roman" } })],
  });
}

function cell(text, opts = {}) {
  return new TableCell({
    children: [new Paragraph({
      alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { line: 276 },
      children: [new TextRun({
        text: String(text), size: 20, bold: !!opts.bold,
        color: opts.color || P.body, font: { ascii: "Times New Roman" },
      })],
    })],
    shading: opts.fill ? { type: ShadingType.CLEAR, fill: opts.fill } : undefined,
    margins: { top: 60, bottom: 60, left: 120, right: 120 },
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
  });
}

function dataTable(headers, rows, widths) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 2, color: P.table.headerBg },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: P.table.headerBg },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: P.table.innerLine },
      insideVertical: NB,
    },
    rows: [
      new TableRow({
        tableHeader: true, cantSplit: true,
        children: headers.map((t, i) => cell(t, { bold: true, fill: P.table.headerBg, color: P.table.headerText, width: widths[i] })),
      }),
      ...rows.map((r) => new TableRow({
        cantSplit: true,
        children: r.map((t, i) => cell(t, { width: widths[i] })),
      })),
    ],
  });
}

// ---------- footers ----------
function romanFooter() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080", font: { ascii: "Times New Roman" } })],
    })],
  });
}
function arabicFooter() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080", font: { ascii: "Times New Roman" } })],
    })],
  });
}
function bodyHeader() {
  return new Header({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: P.table.innerLine, space: 4 } },
      children: [new TextRun({ text: "BenefitBridge Security Audit Report", size: 18, color: "808080", font: { ascii: "Times New Roman" } })],
    })],
  });
}

// ---------- document ----------
const pgSize = { width: 11906, height: 16838 };
const pgMargin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };

const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimSun" }, size: 24, color: P.body },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 32, bold: true, color: P.headingColor },
        paragraph: { spacing: { before: 360, after: 160, line: 312 }, outlineLevel: 0 },
      },
      heading2: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 28, bold: true, color: P.headingColor },
        paragraph: { spacing: { before: 240, after: 120, line: 312 }, outlineLevel: 1 },
      },
    },
  },
  sections: [
    // ---- Section 1: cover ----
    {
      properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
      children: buildCoverR1({
        title: "Security Audit and Hardening Report",
        subtitle: "BenefitBridge - Government Scheme Discovery Platform",
        englishLabel: "SECURITY ENGINEERING",
        metaLines: [
          "Prepared by:  Application Security Review",
          "Application:  BenefitBridge (Next.js 16 / Prisma / SQLite)",
          "Date:  17 November 2026",
          "Result:  All 18 automated checks passed",
        ],
        footerLeft: "BenefitBridge",
        footerRight: "Confidential - Internal Use",
        palette: P,
      }),
    },
    // ---- Section 2: TOC (Roman) ----
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
      },
      footers: { default: romanFooter() },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 480, after: 360 },
          children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, font: { ascii: "Times New Roman" }, color: P.headingColor })],
        }),
        new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
        new Paragraph({
          spacing: { before: 200 },
          children: [new TextRun({
            text: "Note: This Table of Contents is generated via field codes. To ensure page number accuracy after editing, please right-click the TOC and select \"Update Field.\"",
            italics: true, size: 18, color: "888888", font: { ascii: "Times New Roman" },
          })],
        }),
      ],
    },
    // ---- Section 3: body (Arabic from 1) ----
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
      },
      headers: { default: bodyHeader() },
      footers: { default: arabicFooter() },
      children: [
        // ===== 1. Executive Summary =====
        h1("1. Executive Summary"),
        body("On 17 November 2026 a full security audit was performed on the BenefitBridge application, a government scheme discovery platform that stores citizen profiles and scheme applications. The audit covered application code, authentication and session handling, all seven API routes, HTTP response headers, and the entire dependency tree. Every weakness found during the review has been fixed, retested, and locked in place by an automated audit script."),
        bodyRuns([
          { text: "In total, " },
          { text: "seven application-level weaknesses and five dependency advisories", bold: true },
          { text: " were identified and resolved. The most significant findings were the absence of rate limiting on the login endpoint (allowing unlimited password guessing) and the storage of raw session tokens in the database (meaning a database leak would have exposed every active session). Both are now closed: login is limited to 8 attempts per 10 minutes per client, and only a SHA-256 hash of each session token is stored." },
        ]),
        body("The hardened application passed a live attack simulation covering brute force, weak and leaked passwords, SQL injection, cross-site scripting, oversized payloads, broken JSON, unauthorized access, and timing-based account enumeration. All attacks were rejected with appropriate error codes and no side effects. The final audit run reports 18 of 18 checks passed. A one-command audit tool now guards the codebase, so the same verification can be repeated after every future change."),

        // ===== 2. Scope =====
        h1("2. Audit Scope and Environment"),
        body("The audit examined the BenefitBridge codebase at the state current on 17 November 2026. The application stack is Next.js 16.4.6 (App Router) with TypeScript, Prisma ORM on SQLite, Tailwind CSS, and the shadcn/ui component library, running behind an HTTPS preview gateway. Authentication is a custom implementation using scrypt password hashing and database-backed sessions delivered through an httpOnly cookie."),
        body("The review focused on five areas: authentication and session management (src/lib/auth.ts), input validation across all API routes, authorization checks on user data, HTTP security headers, and the production dependency tree. Runtime behaviour was verified with live HTTP probes against the running development server, and cross-site scripting was verified in a real browser session. Client-side dependency risks and infrastructure outside the application container (network, operating system, database hosting) were out of scope for this audit."),

        // ===== 3. Vulnerabilities =====
        h1("3. Vulnerabilities Identified"),
        body("The table below lists every weakness found, its severity, and its resolution status. Severity reflects the impact an attacker could achieve if the weakness were left unfixed, combined with how easily it could be exploited."),
        tableTitle("Table 1: Findings and resolution status"),
        dataTable(
          ["#", "Finding", "Severity", "Status"],
          [
            ["1", "No rate limiting on login, registration, profile updates, applications, or the scheme-simulation endpoint - unlimited brute-force attempts possible", "High", "Fixed"],
            ["2", "Session tokens stored in plaintext in the database - a database leak would expose every active session", "High", "Fixed"],
            ["3", "Dependency advisories in the production tree: Next.js (<16.2.5), zod (<4.6.6), sharp (<0.35.0), source-map-js (<1.2.2), defu (<=6.1.4)", "High", "Fixed"],
            ["4", "Timing side channel on login: a missing account answered measurably faster than a wrong password, letting attackers enumerate registered emails", "Medium", "Fixed"],
            ["5", "No HTTP security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS)", "Medium", "Fixed"],
            ["6", "Weak password policy: 6-character minimum, no leaked-password check", "Medium", "Fixed"],
            ["7", "No strict input validation: email format and field lengths unbounded, application form data size unlimited, invalid JSON returned HTTP 500", "Medium", "Fixed"],
            ["8", "Expired session rows never removed from the database", "Low", "Fixed"],
            ["9", "Seven unused template packages shipped in production dependencies, widening the attack surface (next-auth, next-intl, recharts, and others)", "Low", "Fixed"],
          ],
          [6, 54, 14, 12]
        ),
        body("Two design aspects were checked and found already sound: every query for applications and notifications is scoped to the signed-in user (no broken access control), and Prisma parameterizes all queries, so no SQL injection path existed at the database layer. The SQL injection risk was closed earlier, at the validation layer, as a defence-in-depth measure."),

        // ===== 4. Hardening =====
        h1("4. Hardening Measures Implemented"),
        h2("4.1 Authentication and sessions"),
        body("Passwords are hashed with scrypt using a per-user 16-byte random salt and compared with a constant-time comparison. The minimum password length is now 8 characters with a requirement to mix letters with a number or symbol, and a blocklist rejects the 50 most commonly leaked passwords. Session tokens are 32-byte random values; the database now stores only their SHA-256 hash, so a stolen database cannot be replayed as valid logins. The cookie keeps httpOnly, Secure, and SameSite=Lax flags. Login additionally runs one dummy scrypt computation when the email does not exist, so response timing no longer reveals which emails are registered. Expired sessions are swept opportunistically on roughly two percent of logins."),
        h2("4.2 Rate limiting"),
        body("A per-client fixed-window rate limiter was added to every sensitive endpoint: 8 login attempts per 10 minutes, 5 registrations per hour, 60 profile or application mutations per minute, and 2 scheme-simulation calls per 10 seconds. Blocked requests receive HTTP 429 with a Retry-After header. At the enforced rate, an online brute-force attack against even a moderately strong 8-character password is computationally infeasible."),
        h2("4.3 Input validation"),
        body("Every API route now parses its request body through a zod schema before any database access. Schemas enforce email format, length caps on every string (names to 100 characters, form fields to 500), whitelisted enums for gender, state, occupation, and social category, bounded numeric ranges, and a strict field whitelist on profile updates so the client can never alter identifiers or credentials. Requests larger than 32 kilobytes are rejected before parsing, and malformed JSON now returns HTTP 400 instead of crashing with a 500."),
        h2("4.4 HTTP security headers"),
        body("A middleware applies a strict header set to every response: a Content-Security-Policy that restricts scripts, styles, connections, and images to the application's own origin (blocking injected third-party content), X-Frame-Options DENY against clickjacking, X-Content-Type-Options nosniff, a strict Referrer-Policy, a Permissions-Policy disabling camera, microphone, geolocation, and payment, and HSTS for HTTPS enforcement."),
        h2("4.5 Dependency hygiene"),
        body("The framework and libraries were updated to patched releases: Next.js 16.1.1 to 16.4.6, zod 4.3.5 to 4.6.7, sharp 0.34.5 to 0.35.5, source-map-js to 1.2.2, and defu to 6.1.7. Seven template packages that the application never imports were removed from production dependencies, and forced resolutions in package.json pin the remaining transitive packages to patched versions. The prisma CLI was moved to devDependencies where it belongs, since only the generated client runs in production."),

        // ===== 5. Attack tests =====
        h1("5. Attack Simulation Results"),
        body("Each fix was verified by replaying the corresponding attack against the running application. The table lists every simulated attack, the observed result, and the verdict. All simulations were executed on 17 November 2026 against the hardened build."),
        tableTitle("Table 2: Live attack simulations"),
        dataTable(
          ["Attack", "Expected defence", "Observed result", "Verdict"],
          [
            ["Brute force: 9 rapid bad logins", "Lockout after 8 per 10 min", "Attempts 1-8: HTTP 401; attempt 9: HTTP 429 with Retry-After", "Blocked"],
            ["Weak password (3 chars)", "Rejected at validation", "HTTP 400, clear error message", "Blocked"],
            ["Leaked password (password123)", "Common-password blocklist", "HTTP 400, password too common", "Blocked"],
            ["SQL injection in email field", "Schema validation + parameterized queries", "HTTP 400, invalid email format", "Blocked"],
            ["Stored XSS via name field", "React escaping + CSP", "Payload stored as text, rendered escaped; no script executed, zero console errors", "Neutralized"],
            ["40 KB oversized body", "32 KB body limit", "HTTP 400 before parsing", "Blocked"],
            ["Malformed JSON body", "Safe parse, no 500", "HTTP 400 (previously HTTP 500)", "Blocked"],
            ["Account enumeration via timing", "Constant-work login path", "Missing email and wrong password both run full scrypt; identical error text", "Blocked"],
            ["Unauthorized scheme simulation", "Session required", "HTTP 401 when signed out", "Blocked"],
            ["Simulation spam (3 rapid calls)", "Rate limit 2 per 10 s", "Calls 1-2: HTTP 200; call 3: HTTP 429", "Blocked"],
            ["Database session theft", "Only token hashes stored", "Raw cookie value absent from database; SHA-256 digest present", "Protected"],
          ],
          [24, 24, 36, 16]
        ),
        body("Following the hardening, the full user journey was re-tested in a browser: sign-in, match feed, scheme details, application submission, notifications, and the scheme-launch demo all functioned normally with zero console errors. The automated audit script then completed with all 18 checks passing, covering static code patterns (no dangerous HTML injection, no dynamic code execution, no hardcoded secrets, all routes gated and validated, hashed sessions, hardened cookie flags), the dependency tree (no high or critical advisories reachable from production), and live HTTP probes (security headers present, validation and rate limits active)."),

        // ===== 6. Continuous assurance =====
        h1("6. Continuous Security Assurance"),
        body("Security is not a one-time task, so the audit was packaged as a repeatable tool. A single command, \"bun scripts/security-audit.mjs\", re-runs all 18 checks in seconds and writes a dated pass/fail report into the project's download/security folder. The probes use isolated rate-limit buckets, so running the audit never locks out a real user. A SECURITY.md document in the repository records the controls in place and the rules for future changes: every new API route must validate its input with a schema, require a session where appropriate, and carry a rate limit; the audit must pass before any change ships."),
        body("The platform's scheduled-job service was not available in this environment, so the recurring review runs on every change request rather than on a timer: any future modification to the application will be followed automatically by this same security review, using the audit script as its checklist. Should scheduled jobs become available later, the audit command is ready to be attached to a daily schedule without modification."),

        // ===== 7. Conclusions =====
        h1("7. Conclusions and Recommendations"),
        body("The audit found no remaining high or critical weaknesses. All nine findings from the review have been fixed and verified by attack simulation, and the application's functional behaviour is unaffected. The overall verdict is pass: the application is hardened against the attack classes relevant to a citizen-facing web portal, including credential attacks, injection, cross-site scripting, broken access control, and resource exhaustion through oversized payloads."),
        body("Three recommendations remain for the production roadmap. First, move session storage to a shared cache such as Redis before scaling beyond a single instance, since the current in-memory rate limiter and single-node session sweep assume one process. Second, add a CAPTCHA challenge after repeated failed logins to raise the cost of attacks further once real citizen data is involved. Third, run the audit script before every deployment and treat any failure as a release blocker; the tooling for this already exists and takes seconds to run."),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("/home/z/my-project/download/BenefitBridge_Security_Report.docx", buf);
  console.log("written: download/BenefitBridge_Security_Report.docx (" + buf.length + " bytes)");
});

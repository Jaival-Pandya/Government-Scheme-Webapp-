// BenefitBridge Deployment & Implementation Guide — DOCX generator
// Follows docx skill: report scene, Profile A (Formal), R1 cover (GV-1 palette),
// 3-section page numbering (cover / front-matter Roman / body Arabic).
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, NumberFormat, AlignmentType, HeadingLevel,
  WidthType, BorderStyle, ShadingType, PageOrientation, SectionType,
  TableOfContents, PageBreak, TableLayoutType, ExternalHyperlink,
} = require("docx");
const fs = require("fs");

// ─── Palette: GV-1 Official Red (government / public-service report) ───
const P = {
  bg: "FAFAFA", primary: "1A1A1A", accent: "C0392B",
  cover: { titleColor: "1A1A1A", subtitleColor: "606060", metaColor: "707070", footerColor: "A0A0A0" },
  table: { headerBg: "C0392B", headerText: "FFFFFF", accentLine: "C0392B", innerLine: "DDD0D0", surface: "F8F0F0" },
};

// ─── Border constants ───
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

// ─── English document: Times New Roman body (Profile A formal) ───
const FONT = { ascii: "Times New Roman", eastAsia: "Times New Roman" };
const HFONT = { ascii: "Times New Roman", eastAsia: "SimHei" };

function safeText(v, ph) {
  if (v === undefined || v === null || v === "" || String(v) === "NaN" || String(v) === "undefined") return ph || "[n/a]";
  return String(v);
}

// ─── Cover title layout helpers (from design-system.md) ───
function estimateTextWidth(text, pt) {
  let w = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0);
    const isCJK = (code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3000 && code <= 0x303F);
    w += isCJK ? pt * 20 : pt * 11;
  }
  return w;
}
function splitTitleLines(title, maxWidth, pt) {
  if (estimateTextWidth(title, pt) <= maxWidth) return [title];
  const words = title.split(" ");
  const lines = []; let cur = "";
  for (const word of words) {
    const cand = cur ? cur + " " + word : word;
    if (estimateTextWidth(cand, pt) > maxWidth && cur) { lines.push(cur); cur = word; }
    else cur = cand;
  }
  if (cur) lines.push(cur);
  if (lines.length > 1 && lines[lines.length - 1].split(" ").length === 1 && lines[lines.length - 1].length <= 4) {
    const last = lines.pop(); lines[lines.length - 1] += " " + last;
  }
  return lines;
}
function calcTitleLayout(title, maxWidthTwips, preferredPt = 40, minPt = 24) {
  let titlePt = preferredPt, lines;
  while (titlePt >= minPt) {
    lines = splitTitleLines(title, maxWidthTwips, titlePt);
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) { lines = splitTitleLines(title, maxWidthTwips, minPt); titlePt = minPt; }
  return { titlePt, titleLines: lines };
}

// ─── Recipe R1: Pure Paragraph Cover (left-aligned) ───
function buildCoverR1(config) {
  const C = config.palette;
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR - 300;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 40, 24);
  const titleSize = titlePt * 2;

  // calcCoverSpacing (design-system.md), fixedHeight = footer only
  const SAFETY = 1200;
  const usable = 16838 - SAFETY;
  const titleHeight = titleLines.length * (titlePt * 23 + 200);
  const subtitleHeight = config.subtitle ? (12 * 23 + 600) : 0;
  const englishLabelHeight = config.englishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = (config.metaLines || []).length * (10 * 23 + 100);
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + 400 + 3 * 300;
  const remaining = Math.max(usable - contentHeight, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(remaining * 0.45), rawBottom = Math.floor(remaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);

  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: C.accent, space: 12 };
  const children = [];
  children.push(new Paragraph({ spacing: { before: topSpacing } }));
  if (config.englishLabel) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.accent, space: 8 } },
      children: [new TextRun({ text: config.englishLabel.split("").join("  "), size: 18, color: C.accent, font: { ascii: "Calibri", eastAsia: "SimHei" }, characterSpacing: 40 })],
    }));
  }
  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({ text: titleLines[i], size: titleSize, bold: true, color: C.cover.titleColor, font: HFONT })],
    }));
  }
  if (config.subtitle) {
    children.push(new Paragraph({
      indent: { left: padL }, spacing: { after: 800 },
      children: [new TextRun({ text: config.subtitle, size: 24, color: C.cover.subtitleColor, font: FONT })],
    }));
  }
  for (const line of (config.metaLines || [])) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 24, color: C.cover.metaColor, font: FONT })],
    }));
  }
  children.push(new Paragraph({ spacing: { before: bottomSpacing } }));
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: config.footerLeft || "", size: 16, color: C.cover.footerColor, font: FONT }),
      new TextRun({ text: "                                        " }),
      new TextRun({ text: config.footerRight || "", size: 16, color: C.cover.footerColor, font: FONT }),
    ],
  }));

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: C.bg }, borders: noBorders, verticalAlign: "top",
        children,
      })],
    })],
  })];
}

// ─── Body builders ───
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: P.primary, font: HFONT })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: P.primary, font: HFONT })],
  });
}
function body(text, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 312, after: opts.after ?? 120 },
    children: [new TextRun({ text, size: 24, color: "000000", font: FONT, bold: !!opts.bold })],
  });
}
// Paragraph with mixed runs (for inline links / bold spans)
function bodyRuns(runs, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 312, after: opts.after ?? 120 },
    children: runs,
  });
}
function run(text, o = {}) {
  return new TextRun({ text, size: o.size ?? 24, color: o.color ?? "000000", font: FONT, bold: !!o.bold, italics: !!o.italics });
}
function bullet(text, level = 0) {
  return new Paragraph({
    bullet: { level },
    alignment: AlignmentType.LEFT,
    spacing: { line: 312, after: 60 },
    children: [new TextRun({ text, size: 24, color: "000000", font: FONT })],
  });
}
function codeLine(text) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 276, after: 20 },
    indent: { left: 360 },
    shading: { type: ShadingType.CLEAR, fill: "F5F5F5" },
    children: [new TextRun({ text, size: 20, color: "1A1A1A", font: { ascii: "Courier New", eastAsia: "Courier New" } })],
  });
}
function caption(text) {
  return new Paragraph({
    keepNext: true, alignment: AlignmentType.LEFT,
    spacing: { before: 160, after: 80, line: 312 },
    children: [new TextRun({ text, bold: true, size: 21, color: "404040", font: FONT })],
  });
}

// Horizontal-only business table (Profile A)
function makeTable(headers, rows, widths) {
  const headerRow = new TableRow({
    tableHeader: true, cantSplit: true,
    children: headers.map((text, i) => new TableCell({
      children: [new Paragraph({ spacing: { line: 276 }, children: [new TextRun({ text, bold: true, size: 21, color: P.table.headerText, font: FONT })] })],
      shading: { type: ShadingType.CLEAR, fill: P.table.headerBg },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      width: { size: widths[i], type: WidthType.PERCENTAGE },
    })),
  });
  const dataRows = rows.map((r, ri) => new TableRow({
    cantSplit: true,
    children: r.map((cell, i) => new TableCell({
      children: [new Paragraph({ spacing: { line: 276 }, children: (Array.isArray(cell) ? cell : [new TextRun({ text: safeText(cell), size: 21, color: "000000", font: FONT })]) })],
      shading: ri % 2 === 0 ? { type: ShadingType.CLEAR, fill: P.table.surface } : { type: ShadingType.CLEAR, fill: "FFFFFF" },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      width: { size: widths[i], type: WidthType.PERCENTAGE },
    })),
  }));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 2, color: P.table.accentLine },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: P.table.accentLine },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: P.table.innerLine },
      insideVertical: NB,
    },
    rows: [headerRow, ...dataRows],
  });
}

const pgSize = { width: 11906, height: 16838, orientation: PageOrientation.PORTRAIT };
const pgMargin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };

function pageHeader(title) {
  return new Header({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: "CCCCCC", space: 4 } },
      children: [new TextRun({ text: title, size: 18, color: "808080", font: FONT })],
    })],
  });
}
function pageNumFooter() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080", font: FONT })],
    })],
  });
}

// ══════════════════════════ CONTENT ══════════════════════════

// ── Executive summary (front matter, before TOC) ──
const execSummary = [
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360 },
    children: [new TextRun({ text: "Executive Summary", bold: true, size: 32, font: HFONT, color: P.primary })],
  }),
  body("BenefitBridge is a smart government-scheme discovery platform for Indian citizens. A user completes a five-step questionnaire covering personal, social, financial, educational and occupational details; a deterministic, rule-based eligibility engine then matches the profile against a catalogue of 23 real central and state schemes (21 central, 2 state) and explains, condition by condition, why each scheme is or is not recommended."),
  body("This guide documents the deployed system: its architecture, the complete file inventory, setup and deployment instructions for local and cloud environments, the verification results of the full test suite (60 of 60 assertions passed), and a prioritized roadmap of recommended next additions."),
  body("The platform was verified end-to-end in production mode: the standalone build boots, the landing page serves HTTP 200, the seeded database returns the public scheme catalogue, demo login works, and personalized recommendations are generated. A deployment to the ZCode Sites cloud was prepared and packaged, but the upload step was blocked by an expired sign-in credential on the publishing account; republishing requires only that the account owner sign in again.", { after: 0 }),
  // PageBreak attached to a content-bearing closing line (blank-page prevention)
  new Paragraph({
    spacing: { line: 312, before: 120 },
    children: [
      new TextRun({ text: "The remainder of this guide details the architecture, files, setup steps and the recommended roadmap.", size: 24, color: "000000", font: FONT }),
      new PageBreak(),
    ],
  }),
];

// ── Chapter 1: System overview ──
const ch1 = [
  h1("1. System Overview"),
  body("BenefitBridge answers a single question for every citizen: which government schemes am I actually eligible for, and why? The product is built as a Next.js 16 application (App Router, TypeScript) with a Prisma-managed SQLite database and a shadcn/ui + Tailwind CSS design system. All eligibility decisions are made by a deterministic, explainable rule engine - no AI guessing is involved at any point in the matching process."),
  body("The catalogue ships with 23 schemes catalogued from official ministry portals - flagship programmes such as PM-KISAN Samman Nidhi, Ayushman Bharat PM-JAY, PM Awas Yojana (Gramin and Urban 2.0), Post-Matric Scholarship for SC Students, Stand-Up India, PM Fasal Bima Yojana and others, plus two state-specific schemes (Madhya Pradesh Ladli Behna and Tamil Nadu Kalaignar Magalir Urimai Thogai). Every scheme record carries the official website URL and a last-verification date; none is invented."),
  h2("1.1 Eligibility statuses explained to the user"),
  body("Every scheme receives exactly one of four statuses from the engine. This is the core trust contract of the platform, and the wording shown to users is explicit that it is not government approval:"),
  caption("Table 1: The four eligibility statuses"),
  makeTable(
    ["Status", "Meaning", "Engine rule"],
    [
      ["Eligible", "All known mandatory conditions are satisfied.", "No failed and no unknown conditions."],
      ["Possibly eligible", "Some required information is missing or needs clarification.", "No failed conditions, at least one unknown."],
      ["Needs verification", "The scheme depends on a government list or committee decision.", "No failed or unknown conditions, verification flag set."],
      ["Not eligible", "At least one mandatory condition is not satisfied.", "At least one failed condition."],
    ],
    [18, 42, 40],
  ),
  body("Missing information never counts as satisfying a condition: an unanswered income question marks income-based schemes as possibly eligible rather than eligible. Final eligibility always rests with the concerned government department, and the interface states this beside every result."),
];

// ── Chapter 2: Architecture ──
const ch2 = [
  h1("2. Implementation Architecture"),
  body("The feature set was integrated into the existing website architecture rather than replacing it: the original scheme browsing, filtering and authentication flows are preserved, and the new eligibility functionality layers on top of the same Prisma models and API conventions."),
  h2("2.1 Layered view"),
  caption("Table 2: Layers and responsibilities"),
  makeTable(
    ["Layer", "Technology", "Responsibility"],
    [
      ["Frontend", "Next.js 16 App Router, React 19, shadcn/ui, Tailwind CSS", "Questionnaire wizard, dashboard tabs, scheme cards, admin console"],
      ["API", "Next.js route handlers (13 routes under /api)", "Auth, profile, recommendations, schemes, saved schemes, applications, admin, notifications"],
      ["Domain logic", "TypeScript modules in src/lib", "Eligibility engine, questionnaire definition and branching, validation, security"],
      ["Data", "Prisma ORM + SQLite (db/custom.db)", "Users, sessions, schemes, applications, notifications, saved schemes, audit log"],
      ["Security", "Middleware + lib modules", "CSP and security headers, scrypt password hashing, rate limiting, session cookies"],
    ],
    [16, 36, 48],
  ),
  h2("2.2 The eligibility engine (src/lib/recommend.ts, 359 lines)"),
  body("The engine is a pure, deterministic function of (user profile, scheme record). For each active scheme it evaluates every mandatory condition - age window, gender, state, social category, income ceiling, occupation, education level, landholding, disability requirement, marital status - and emits one of pass, fail or unknown per condition. Statuses roll up as defined in Table 1, and results are ranked eligible first, then by profile fit (occupation match, state match, category match). Conditions the engine cannot decide from the profile stay unknown, which is what makes missing information visible instead of silently ignored."),
  body("Complex rules are supported: AND/OR condition groups, exceptions recorded as eligibility notes, multiple accepted categories, and state-specific requirements (a scheme restricted to one state fails for users from other states but is marked all-India when its state list is null)."),
  h2("2.3 The questionnaire (src/lib/questionnaire.ts, 413 lines)"),
  body("The questionnaire is defined as data, not hard-coded forms: five steps (personal, social, financial, education, occupation), each field with type, options, validation and visibility rules. Conditional branching is declarative - the farming-activity question appears only for farmers, the disability-certificate question only for persons with disability, the ration-card-type question only for ration-card holders, and business questions only for business owners. Validation (via zod schemas in src/lib/validation.ts) rejects impossible dates, future dates of birth, negative incomes and out-of-range percentages, and hidden branch answers never block submission."),
  h2("2.4 Data model (prisma/schema.prisma)"),
  body("The User model carries the full questionnaire profile (60+ fields covering identity, social category, disability, income, education and occupation branches). Scheme records carry structured eligibility fields (age window, gender and category lists, income ceiling, occupation and education lists, landholding minimum, disability flag, state list, verification flag) alongside human-readable benefits, documents, application steps and the official website. Session, Application, SavedScheme, Notification and SchemeAudit models complete the picture; every administrative change writes an audit-log entry."),
];

// ── Chapter 3: PRD coverage ──
const ch3 = [
  h1("3. Requirements Coverage"),
  body("Every numbered section of the project brief is implemented and verified. The table below maps each requirement area to where it lives in the codebase and how it was verified."),
  caption("Table 3: Brief-to-implementation mapping"),
  makeTable(
    ["Brief section", "Implementation", "Verified by"],
    [
      ["2. Multi-step questionnaire (5 steps)", "src/lib/questionnaire.ts; questionnaire.tsx wizard with progress indicator, Back/Next, autosave draft", "Test suite 11-12; manual run"],
      ["3. Dynamic / conditional questions", "Declarative visibility rules; PwD, farmer, student, business-owner branches; optional questions skippable", "Test suite 11 (8 assertions)"],
      ["4. Scheme database structure", "Prisma Scheme model with structured eligibility fields, AND/OR rules, exceptions, state lists, verification dates", "Test suite 5-6, 15"],
      ["5. Eligibility engine (4 statuses)", "src/lib/recommend.ts; deterministic pass/fail/unknown per condition", "Test suites 1-10 (60 assertions total)"],
      ["6. Recommendation dashboard", "dashboard.tsx tabs: For you / Browse / Saved / Applications / Profile (+ Admin); full-detail dialog with documents, process, official link, verification date; save-scheme feature", "Manual run; API test"],
      ["7. Eligibility explanation", "Per-condition pass/fail/unknown table in scheme-dialog.tsx; disclaimer on every result", "Manual run"],
      ["8. Filtering and search", "/api/schemes with combined filters (state, gender, occupation, category, level); Browse tab integrates with personalized results", "Test suite 14"],
      ["9. UX / UI requirements", "Responsive layout, keyboard navigation, loading skeletons, empty states, error toasts, status badges", "Manual run"],
      ["10. Admin dashboard", "admin-tab.tsx: scheme CRUD, eligibility editing, activate/deactivate, verify action recording last-verification date, audit log; role-gated to admin", "Test suite 15; manual run"],
      ["11. Data accuracy and security", "Only real schemes with official URLs and verification dates; scrypt password hashing; session cookies httpOnly; rate limiting; CSP headers; zod validation everywhere; no sensitive data in logs", "Security audit scripts; test suite 12"],
      ["12. Testing", "15 test suites covering the full brief matrix", "60 of 60 assertions passed"],
    ],
    [24, 46, 30],
  ),
  body("The test matrix explicitly covers: a user matching all conditions; a user failing exactly one mandatory condition; missing information; all social categories; state-specific schemes; central versus state schemes; income boundary values (at the ceiling, one rupee above); age boundary values; multiple simultaneous conditions; disability rules; questionnaire branching; invalid inputs; the no-matching-schemes case; and inactive schemes being excluded."),
];

// ── Chapter 4: File inventory ──
const ch4 = [
  h1("4. Files Created and Modified"),
  body("The eligibility feature set spans 11 application components, 13 API routes, 8 library modules, the Prisma schema, the seed script and the test suite - roughly 5,600 lines of application code. The files below are the ones that carry the feature; shared UI primitives (src/components/ui/*) and configuration files are unchanged from the original site."),
  h2("4.1 Domain logic (src/lib)"),
  caption("Table 4: Library modules"),
  makeTable(
    ["File", "Lines", "Purpose"],
    [
      ["recommend.ts", "359", "Eligibility engine: condition evaluation, 4-status rollup, ranking"],
      ["questionnaire.ts", "413", "5-step questionnaire definition, branching rules, visibility"],
      ["schemes-data.ts", "735", "23 seeded schemes catalogued from official portals"],
      ["validation.ts", "n/a", "zod schemas for every API input, length-capped strings"],
      ["auth.ts", "n/a", "scrypt hashing, DB-backed sessions, anti-enumeration login timing"],
      ["security.ts", "n/a", "Client-IP extraction, in-memory fixed-window rate limiting"],
      ["db.ts", "n/a", "Prisma client singleton"],
      ["utils.ts", "n/a", "Shared helpers (cn class merge)"],
    ],
    [26, 12, 62],
  ),
  h2("4.2 API routes (src/app/api)"),
  caption("Table 5: HTTP endpoints"),
  makeTable(
    ["Endpoint", "Method", "Purpose"],
    [
      ["/api/auth/register, /login, /logout, /me", "POST/GET", "Authentication with scrypt + session cookies"],
      ["/api/profile", "GET/PUT", "Questionnaire profile read and save"],
      ["/api/recommendations", "GET", "Engine results: all four statuses per scheme"],
      ["/api/schemes", "GET", "Public catalogue with combined filters"],
      ["/api/schemes/simulate", "POST", "What-if: run engine on supplied profile without saving"],
      ["/api/saved-schemes", "GET/POST", "Bookmark toggle and list"],
      ["/api/applications", "GET/POST", "Application tracking per scheme"],
      ["/api/notifications", "GET/POST", "Match and status notifications"],
      ["/api/admin/schemes", "GET/POST/PATCH", "Admin CRUD, verify, activate/deactivate, audit log"],
    ],
    [34, 14, 52],
  ),
  h2("4.3 Frontend components (src/components/app)"),
  caption("Table 6: UI components"),
  makeTable(
    ["File", "Lines", "Purpose"],
    [
      ["questionnaire.tsx", "462", "5-step wizard: progress, branching, validation, autosave"],
      ["dashboard.tsx", "587", "Tabbed results dashboard with the four result sections"],
      ["scheme-dialog.tsx", "345", "Full details + per-condition eligibility explanation table"],
      ["scheme-card.tsx", "140", "Result card with status badges and save action"],
      ["admin-tab.tsx", "417", "Admin console: CRUD, verify, audit log"],
      ["profile-tab.tsx", "253", "Profile view and questionnaire re-entry"],
      ["applications-tab.tsx", "80", "Saved applications tracking"],
      ["auth-screen.tsx", "150", "Sign-in / registration"],
      ["notifications-popover.tsx", "74", "Notification bell and list"],
    ],
    [28, 10, 62],
  ),
  h2("4.4 Data and tooling"),
  body("prisma/schema.prisma (142 lines) defines the seven models; scripts/seed.ts (75 lines) loads the 23 schemes and demo accounts; scripts/test-eligibility.ts (326 lines) is the 15-suite test harness. The middleware src/middleware.ts (48 lines) applies the content-security-policy and security headers to every response. For deployment, scripts/restage-site.sh rebuilds the cloud package from a fresh production build."),
];

// ── Chapter 5: Setup instructions ──
const ch5 = [
  h1("5. Setup and Deployment Instructions"),
  h2("5.1 Prerequisites"),
  body("Node.js 24 (or Bun 1.3+), npm or Bun for package management, and SQLite bundled with Prisma (no separate database server). The application listens on port 3000 by default; the PORT environment variable overrides this."),
  h2("5.2 Local development setup"),
  codeLine("bun install                # or: npm install"),
  codeLine("cp .env.example .env       # then set DATABASE_URL if not default"),
  codeLine("npx prisma db push         # create/sync the SQLite schema"),
  codeLine("npx prisma generate        # generate the Prisma client"),
  codeLine("bunx tsx scripts/seed.ts   # load 23 schemes + demo accounts"),
  codeLine("bun run dev                # http://localhost:3000"),
  body("The .env file needs a single variable, DATABASE_URL, pointing at the SQLite file (default: file:./db/custom.db). A template is provided as env.example.txt in the delivery package."),
  h2("5.3 Demo accounts"),
  caption("Table 7: Seeded demo accounts"),
  makeTable(
    ["Role", "Email", "Password", "Purpose"],
    [
      ["Citizen (farmer)", "ramesh@test.com", "secret123", "Full profile; PM-KISAN eligible path"],
      ["Citizen (student)", "sunita@test.com", "testpass123", "SC student; scholarship matches"],
      ["Admin", "admin@benefitbridge.test", "admin1234", "Scheme administration dashboard"],
    ],
    [22, 30, 18, 30],
  ),
  h2("5.4 Production build (self-hosting)"),
  codeLine("npm run build              # next build; outputs .next/standalone"),
  codeLine("node .next/standalone/server.js   # serves on PORT (default 3000)"),
  body("The standalone output bundles the traced production dependencies; static assets and the public directory are copied into it by the build script. Point DATABASE_URL at a writable location for the SQLite file, and seed once before first start. Any Node 20+ host (VPS, container, PM2, systemd) can run the standalone server; it binds 0.0.0.0 and respects PORT."),
  h2("5.5 Cloud deployment package (ready to upload)"),
  body("Two packages are included in the delivery: benefitbridge-source.tar.gz (source tree without node_modules - build and run as in 5.2/5.4) and benefitbridge-standalone.tar.gz (the prebuilt, self-contained production package: server, dependencies, static assets, seed database and start script - 65 MB unpacked, 22 MB compressed). The standalone package boots with bash start.sh, copies the seeded database to a writable data directory on first boot, and serves on port 3000."),
  body("A ZCode Sites deployment was fully prepared with this exact package and passed the platform health check locally (HTTP 200 on the landing page, catalogue, login and recommendation APIs verified). The final upload was blocked only by an expired sign-in credential on the publishing account; signing in again and re-running the deploy publishes the same package without any rebuild."),
  h2("5.6 Test suite"),
  codeLine("bunx tsx scripts/test-eligibility.ts   # 15 suites, 60 assertions"),
  codeLine("npx tsc --noEmit                      # type check (src/ clean)"),
  body("Latest run: 60 passed, 0 failed. The suite covers the full brief matrix (section 3) including boundary conditions, branching, invalid inputs and inactive-scheme exclusion, and verifies seeded-data integrity (all schemes have official websites and verification dates)."),
];

// ── Chapter 6: Next additions ──
const ch6 = [
  h1("6. Recommended Next Additions"),
  body("The platform is production-ready for its current scope. The additions below are prioritized by user value; the first three are the natural next milestone for a public-interest launch."),
  h2("6.1 High priority"),
  body("Persistent cloud storage. The deployed cloud instance uses temporary storage: user registrations, applications and admin edits are lost when the instance restarts (seeded data always returns). Moving the SQLite file to a mounted volume, or migrating to Postgres via Prisma, makes the site durable. This is the single change that matters most before sharing the link widely.", { bold: false }),
  body("Scheme coverage expansion. The catalogue carries 23 verified schemes; India runs hundreds more (state schemes alone number in the thousands). A content pipeline that adds schemes from official portals - each with source URL and verification date recorded, per the accuracy rules - multiplies the platform's usefulness. The admin console already supports the workflow."),
  body("Aadhaar-adjacent e-KYV (know your verification). Integrating DigiLocker APIs would let users import official documents (income certificates, caste certificates, disability certificates) instead of self-reporting them, converting possibly-eligible results into verified-eligible ones."),
  h2("6.2 Medium priority"),
  body("Application status tracking. The data model already stores applications with a submitted/under-review/approved status; wiring this to confirmation numbers and department URLs (many states expose application-status APIs) closes the loop from discovery to outcome."),
  body("Localization. Hindi and regional-language UI would broaden reach substantially; the questionnaire and scheme content are the main translation surfaces. Next.js i18n routing plus translated scheme descriptions is a contained work package."),
  body("Accessibility audit pass. The UI is keyboard-navigable and labelled; a formal WCAG 2.1 AA audit with screen-reader testing on the questionnaire wizard would certify the standard for a government-adjacent service."),
  h2("6.3 Longer term"),
  body("Renewal and deadline reminders (notifications exist in the data model), a scheme-comparison view, offline-capable PWA mode for low-connectivity districts, and analytics for administrators on which schemes citizens search for but do not qualify for - a useful gap signal for policy teams."),
];

// ── Assemble document ──
const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: FONT, size: 24, color: "000000" },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: HFONT, size: 32, bold: true, color: P.primary },
        paragraph: { spacing: { before: 360, after: 160, line: 312 }, outlineLevel: 0 },
      },
      heading2: {
        run: { font: HFONT, size: 28, bold: true, color: P.primary },
        paragraph: { spacing: { before: 280, after: 120, line: 312 }, outlineLevel: 1 },
      },
    },
  },
  sections: [
    // Section 1: Cover — no page number
    {
      properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
      children: buildCoverR1({
        title: "BenefitBridge Deployment and Implementation Guide",
        subtitle: "Smart Government Scheme Eligibility and Recommendation System",
        englishLabel: "DEPLOYMENT GUIDE",
        metaLines: [
          "Version 1.0 - Production Build",
          "Platform: Next.js 16 + Prisma + SQLite",
          "Test status: 60 of 60 assertions passed",
          "Date: 6 December 2026",
        ],
        footerLeft: "BenefitBridge",
        footerRight: "December 2026",
        palette: P,
      }),
    },
    // Section 2: Front matter (exec summary + TOC) — Roman numerals
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
      },
      headers: { default: pageHeader("BenefitBridge Deployment and Implementation Guide") },
      footers: { default: pageNumFooter() },
      children: [
        ...execSummary,
        new Paragraph({
          alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360 },
          children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, font: HFONT, color: P.primary })],
        }),
        new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
        new Paragraph({
          spacing: { before: 200 },
          children: [new TextRun({ text: "Note: This Table of Contents is generated via field codes. To ensure page number accuracy after editing, please right-click the TOC and select \"Update Field.\"", italics: true, size: 18, color: "888888", font: FONT })],
        }),
      ],
    },
    // Section 3: Body — Arabic numerals from 1
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
      },
      headers: { default: pageHeader("BenefitBridge Deployment and Implementation Guide") },
      footers: { default: pageNumFooter() },
      children: [...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("/home/z/my-project/download/BenefitBridge_Deployment_Guide.docx", buf);
  console.log("Written:", buf.length, "bytes");
});

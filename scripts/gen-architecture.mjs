// Generates docs/architecture.excalidraw — run: node scripts/gen-architecture.mjs
// Open the output at https://excalidraw.com (File → Open) or with the VS Code Excalidraw extension.
import { mkdirSync, writeFileSync } from "node:fs";

const els = [];
let n = 1;
const uid = (p) => `${p}-${n++}`;
const seed = () => Math.floor(Math.random() * 2 ** 31);

const C = {
  ink: "#1e1e2e",
  violet: ["#7c3aed", "#ede9fe"],
  aqua: ["#0891b2", "#cffafe"],
  coral: ["#e11d48", "#ffe4e6"],
  lime: ["#4d7c0f", "#ecfccb"],
  amber: ["#b45309", "#fef3c7"],
  slate: ["#475569", "#f1f5f9"],
};

const base = (o) => ({
  angle: 0,
  strokeColor: C.ink,
  backgroundColor: "transparent",
  fillStyle: "solid",
  strokeWidth: 2,
  strokeStyle: "solid",
  roughness: 1,
  opacity: 100,
  groupIds: [],
  frameId: null,
  roundness: null,
  seed: seed(),
  version: 1,
  versionNonce: seed(),
  isDeleted: false,
  boundElements: [],
  updated: 1766300000000,
  link: null,
  locked: false,
  ...o,
});

const measure = (text, size) => {
  const lines = text.split("\n");
  return {
    width: Math.max(...lines.map((l) => l.length)) * size * 0.56,
    height: lines.length * size * 1.25,
  };
};

function text(str, x, y, { size = 16, color = C.ink, align = "left", containerId = null, family = 2 } = {}) {
  const { width, height } = measure(str, size);
  const el = base({
    id: uid("t"),
    type: "text",
    x,
    y,
    width,
    height,
    strokeColor: color,
    text: str,
    originalText: str,
    fontSize: size,
    fontFamily: family,
    textAlign: align,
    verticalAlign: containerId ? "middle" : "top",
    containerId,
    lineHeight: 1.25,
    autoResize: true,
  });
  els.push(el);
  return el;
}

/** Rectangle with centred label. */
function box(label, x, y, w, h, [stroke, fill] = C.slate, { size = 15, dashed = false, rounded = true } = {}) {
  const r = base({
    id: uid("b"),
    type: "rectangle",
    x,
    y,
    width: w,
    height: h,
    strokeColor: stroke,
    backgroundColor: fill,
    strokeStyle: dashed ? "dashed" : "solid",
    roundness: rounded ? { type: 3 } : null,
  });
  els.push(r);
  const t = text(label, x + 8, y + 8, { size, align: "center", containerId: r.id });
  t.x = x + (w - t.width) / 2;
  t.y = y + (h - t.height) / 2;
  r.boundElements.push({ type: "text", id: t.id });
  return r;
}

/** Large lane / zone with a title in the top-left corner. */
function zone(title, x, y, w, h, [stroke, fill]) {
  const r = base({
    id: uid("z"),
    type: "rectangle",
    x,
    y,
    width: w,
    height: h,
    strokeColor: stroke,
    backgroundColor: fill,
    fillStyle: "hachure",
    strokeStyle: "dashed",
    opacity: 60,
    roundness: { type: 3 },
  });
  els.push(r);
  text(title, x + 16, y + 12, { size: 22, color: stroke, family: 1 });
  return r;
}

const edge = (el, side) => {
  const { x, y, width: w, height: h } = el;
  return {
    l: [x, y + h / 2],
    r: [x + w, y + h / 2],
    t: [x + w / 2, y],
    b: [x + w / 2, y + h],
  }[side];
};

function arrow(from, fs, to, ts, label, { color = C.ink, dashed = false, bend = null } = {}) {
  const [x1, y1] = edge(from, fs);
  const [x2, y2] = edge(to, ts);
  const pts = [[0, 0]];
  if (Array.isArray(bend)) for (const [ax, ay] of bend) pts.push([ax - x1, ay - y1]);
  if (bend === "hv") pts.push([x2 - x1, 0]);
  if (bend === "vh") pts.push([0, y2 - y1]);
  pts.push([x2 - x1, y2 - y1]);
  const a = base({
    id: uid("a"),
    type: "arrow",
    x: x1,
    y: y1,
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
    strokeColor: color,
    strokeStyle: dashed ? "dashed" : "solid",
    roundness: { type: 2 },
    points: pts,
    lastCommittedPoint: null,
    startBinding: { elementId: from.id, focus: 0, gap: 4 },
    endBinding: { elementId: to.id, focus: 0, gap: 4 },
    startArrowhead: null,
    endArrowhead: "arrow",
    elbowed: false,
  });
  els.push(a);
  from.boundElements.push({ type: "arrow", id: a.id });
  to.boundElements.push({ type: "arrow", id: a.id });
  if (label) {
    const mid = pts[Math.floor(pts.length / 2)];
    const t = text(label, 0, 0, { size: 13, color, align: "center", containerId: a.id });
    t.x = x1 + mid[0] / (pts.length === 2 ? 2 : 1) - t.width / 2;
    t.y = y1 + mid[1] / (pts.length === 2 ? 2 : 1) - t.height / 2;
    a.boundElements.push({ type: "text", id: t.id });
  }
  return a;
}

// ───────────────────────── Title ─────────────────────────
text("Lumora — system architecture", 40, -110, { size: 36, family: 1, color: C.violet[0] });
text(
  "Privacy-first web analytics · Next.js 15 App Router · Prisma · PostgreSQL 16 · NextAuth v5",
  40,
  -60,
  { size: 16, color: C.slate[0] },
);

// ───────────────────────── Zones ─────────────────────────
const Z = { y: 0, h: 1320 };
zone("① Clients", 0, Z.y, 330, Z.h, C.amber);
zone("② Edge", 370, Z.y, 300, Z.h, C.coral);
zone("③ Next.js app (pages + route handlers)", 710, Z.y, 760, Z.h, C.violet);
zone("④ Domain & libraries", 1510, Z.y, 520, Z.h, C.aqua);
zone("⑤ Data & external", 2070, Z.y, 420, Z.h, C.lime);

// ① Clients
const site = box("Tracked website\n<script src=\"/tracking-script.js\"\n data-domain=\"example.com\">", 30, 80, 270, 110, C.amber, { size: 14 });
const owner = box("Dashboard user\n(browser, signed in)", 30, 300, 270, 80, C.amber);
const viewer = box("Public viewer\n/share/:token · /demo", 30, 470, 270, 80, C.amber);
const apiUser = box("API consumer\nAuthorization: Bearer lm_…", 30, 640, 270, 80, C.amber);
const ops = box("Ops / uptime monitor", 30, 810, 270, 60, C.amber);

// ② Edge
const mw = box("middleware.ts\nJWT session check (edge-safe\nauth.config) · redirect to /signin", 395, 280, 250, 120, C.coral, { size: 14 });
const hdr = box("next.config.ts headers\nCSP · HSTS · X-Frame-Options\nnosniff · Permissions-Policy\nCORS on tracking script", 395, 470, 250, 130, C.coral, { size: 14 });
const cdn = box("Static assets\n/tracking-script.js (<1 KB)\n/logo.svg · /icon.svg", 395, 80, 250, 110, C.coral, { size: 14 });

// ③ App — pages
text("Pages (RSC)", 735, 60, { size: 17, color: C.violet[0] });
const pLanding = box("/  landing · /signin", 735, 95, 220, 56, C.violet);
const pProjects = box("/projects\ngrid + sparklines", 735, 165, 220, 66, C.violet);
const pDash = box("/projects/[website]\nOverview · Goals · Engagement\nPerformance · Health · Setup", 735, 245, 220, 100, C.violet, { size: 13 });
const pSettings = box("/settings\naccount · API keys · theme", 735, 360, 220, 66, C.violet);
const pDemo = box("/demo → first public share", 735, 440, 220, 50, C.violet, { size: 13 });
const pShare = box("/share/[token]\nread-only dashboard", 735, 510, 220, 66, C.violet);

const pIncidents = box("/incidents · /incidents/[id] · /runbooks\nalerts · report · fix notes", 735, 780, 220, 80, C.violet, { size: 13 });

// ③ App — API
text("Route handlers (/api)", 990, 60, { size: 17, color: C.violet[0] });
const aTrack = box("POST /api/track\nzod · origin/host match · bot filter\nrate limit 120/min · 16 KB cap\n→ Event + legacy aggregates (1 tx)", 990, 95, 450, 110, C.coral, { size: 14 });
const aProject = box("/api/project · /api/project/[id]\nCRUD (owner-scoped) · live · export (CSV/JSON)\ngoals · share · verify (install check)", 990, 225, 450, 100, C.violet, { size: 14 });
const aKeys = box("/api/keys · /api/keys/[id]\nhashed API keys (create / revoke)", 990, 345, 450, 66, C.violet, { size: 14 });
const aV1 = box("GET /api/v1/stats\nsummary + breakdowns via API key", 990, 430, 450, 66, C.violet, { size: 14 });
const aAuth = box("/api/auth/[...nextauth]\nGoogle OAuth · dev-only demo login", 990, 515, 450, 66, C.violet, { size: 14 });
const aMisc = box("/api/health · /api/account (delete)\n/api/logs (admin)", 990, 600, 450, 66, C.violet, { size: 14 });

const aIncidents = box("/api/cron/monitor · /api/incidents/[id]/investigate\n/api/agent/tools (run token) · /api/ai-credential\n/api/runbooks · /api/incidents/[id]/fix", 990, 780, 450, 80, C.violet, { size: 14 });

// ④ Domain
const ucMon = box("use-cases: monitoring · investigate · alerts · memory\nrules open incidents · AI explains them", 1535, 600, 470, 80, C.aqua, { size: 14 });
const ucDash = box("use-cases/dashboard.ts\nloadDashboard(project, range)", 1535, 245, 470, 70, C.aqua, { size: 14 });
const daStats = box("data-access/stats.ts  (raw SQL)\nsummary · timeseries · breakdowns · live\nevents · scroll · performance (p75) · goals\nexport · sparklines", 1535, 335, 470, 120, C.aqua, { size: 14 });
const ucProj = box("use-cases + data-access/projects.ts\nowner-scoped CRUD · project-access.ts\n(owned / shared / API-key resolution)", 1535, 475, 470, 100, C.aqua, { size: 14 });
const libTrack = box("lib: visitor.ts (daily-salted SHA-256 hash)\nuser-agent.ts · geo/* · validations.ts\nrate-limit.ts", 1535, 95, 470, 100, C.aqua, { size: 14 });
const libSafe = box("lib/safe-fetch.ts  SSRF guard\nprivate-IP block on every redirect\n6 s timeout · 1.5 MB cap", 1535, 720, 470, 100, C.aqua, { size: 14 });
const libEnv = box("lib/env.ts (zod env validation)\nlib/api.ts (json · fail · requireUser)", 1535, 840, 470, 70, C.aqua, { size: 14 });

// ⑤ Data
const db = box("PostgreSQL 16 + pgvector  (Prisma ORM)\n\nUser · Account · Session\nProject (isPublic, shareToken)\nEvent  ← raw, indexed by\n  (projectId, createdAt)\nGoal · ApiKey (sha-256)\nPageView · Visit · … (legacy)", 2095, 160, 370, 260, C.lime, { size: 15 });
const google = box("Google OAuth", 2095, 600, 370, 60, C.lime);
const web = box("Customer websites\n(metadata + install verify)", 2095, 740, 370, 80, C.lime);
const ddg = box("icons.duckduckgo.com\n(favicons, client-side)", 2095, 850, 370, 70, C.lime, { size: 14, dashed: true });

const agent = box("agent/  (Python · FastAPI · LangGraph)\ninvestigate ⇄ tools → verify\nembeddings for memory search", 2095, 950, 370, 90, C.lime, { size: 14 });
const llm = box("Any AI provider\n(the user's own key)", 2095, 1080, 370, 70, C.lime, { size: 14 });
const cron = box("monitor/  Cloudflare Worker\nevery 5 minutes", 30, 910, 270, 70, C.amber, { size: 14 });

// ───────────────────────── Flows ─────────────────────────
arrow(site, "r", cdn, "l", "loads script", { color: C.amber[0] });
arrow(site, "t", aTrack, "t", "① sendBeacon pageview / event", { color: C.coral[0], bend: [[165, -20], [1215, -20]] });
arrow(aTrack, "r", libTrack, "l", "hash · parse UA · geo", { color: C.coral[0] });
arrow(libTrack, "r", db, "l", "INSERT Event", { color: C.coral[0], bend: [[2050, 145], [2050, 290]] });

arrow(owner, "r", mw, "l", "② request", { color: C.violet[0] });
arrow(mw, "r", pDash, "l", "authorised", { color: C.violet[0] });
arrow(pDash, "r", aProject, "l", "live · goals · export", { color: C.violet[0] });
arrow(pDash, "t", ucDash, "t", "RSC data load", { color: C.aqua[0], bend: [[845, 238], [975, 238], [975, 215], [1770, 215]] });
arrow(ucDash, "b", daStats, "t", "", { color: C.aqua[0] });
arrow(daStats, "r", db, "l", "SELECT (aggregates)", { color: C.aqua[0] });

arrow(viewer, "r", hdr, "l", "③ public", { color: C.amber[0] });
arrow(hdr, "r", pShare, "l", "", { color: C.amber[0] });
arrow(pShare, "b", ucProj, "b", "shareToken → loadDashboard", { color: C.amber[0], bend: [[845, 690], [1770, 690]] });

arrow(apiUser, "r", aV1, "l", "④ Bearer key", { color: C.amber[0], bend: [[970, 680], [970, 463]] });
arrow(aV1, "r", ucProj, "l", "hash → user", { color: C.violet[0] });
arrow(ucProj, "r", db, "b", "", { color: C.aqua[0], bend: [[2280, 525]] });

arrow(aAuth, "r", google, "l", "OAuth 2.0", { color: C.lime[0], bend: [[1505, 548], [1505, 630]] });
arrow(aProject, "r", libSafe, "l", "verify / metadata", { color: C.violet[0], bend: [[1490, 275], [1490, 770]] });
arrow(libSafe, "r", web, "l", "safe GET", { color: C.lime[0] });
arrow(ops, "r", aMisc, "b", "GET /api/health", { color: C.amber[0], bend: [[1215, 840]] });

arrow(cron, "r", aIncidents, "b", "⑤ check sites", { color: C.amber[0], bend: [[1215, 945]] });
arrow(pIncidents, "r", aIncidents, "l", "", { color: C.violet[0] });
arrow(aIncidents, "r", ucMon, "l", "", { color: C.violet[0] });
arrow(ucMon, "r", agent, "l", "run + steps", { color: C.lime[0], bend: [[2050, 640], [2050, 995]] });
arrow(agent, "b", llm, "t", "", { color: C.lime[0] });

// ───────────────────────── Footer: tooling & deploy ─────────────────────────
const fy = 1000;
text("Tooling & delivery", 735, fy, { size: 20, family: 1, color: C.slate[0] });
box("Vitest\nunit + integration (seeded DB)", 735, fy + 40, 220, 80, C.slate, { size: 14 });
box("Playwright\nheadless visual / E2E", 970, fy + 40, 220, 80, C.slate, { size: 14 });
box("docker-compose\nPostgres 16 on :5439", 1205, fy + 40, 220, 80, C.slate, { size: 14 });
box("prisma/seed.ts\n90 days of demo traffic", 1440, fy + 40, 220, 80, C.slate, { size: 14 });
box("Deploy\nVercel  or  Docker (output: standalone)", 1675, fy + 40, 330, 80, C.slate, { size: 14 });

text(
  "Legend:  ① ingestion   ② owner dashboard   ③ public share / demo   ④ read-only stats API   ⑤ incidents      dashed box = third-party, browser-side only",
  735,
  fy + 150,
  { size: 14, color: C.slate[0] },
);

const doc = {
  type: "excalidraw",
  version: 2,
  source: "https://excalidraw.com",
  elements: els,
  appState: { viewBackgroundColor: "#ffffff", gridSize: 20 },
  files: {},
};
mkdirSync("docs", { recursive: true });
writeFileSync("docs/architecture.excalidraw", JSON.stringify(doc, null, 2));
console.log(`wrote docs/architecture.excalidraw (${els.length} elements)`);

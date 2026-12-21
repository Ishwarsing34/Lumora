# Analytics Platform: Upgrade Plan

_Drafted 2026-12-21. Nothing has been changed yet. This plan needs your approval first._

---

## 1. Where the project stands

**What it is:** a self-hosted, privacy-friendly web analytics SaaS (in the style of Plausible or Umami). Users sign in with Google, add a website (a "project"), paste a `<script>` tag into their site, and see traffic stats.

**Stack:** Next.js 15.1 (App Router) · React 19 · TypeScript · Prisma 6 + PostgreSQL · NextAuth v5 beta (Google) · Tailwind 3 + shadcn/Radix · Framer Motion · Recharts · Zustand · Shiki · pnpm · Docker (Postgres only)

### Working
| Area | Status |
|---|---|
| Landing page (hero, features, FAQ, CTA, marquee) | ✅ Built, though generic: one accent colour (`#C05D5D`) on near-black |
| Google sign-in and route protection (middleware) | ✅ |
| Project CRUD (create / edit / delete modals, API routes) | ✅ |
| Tracking script (`public/tracking-script.js`): pageviews, sessions, SPA routing, UTM, scroll depth, outbound links, downloads, forms, perf timing | ✅ Collects a lot |
| `/api/track` ingestion → aggregated counters (daily visits, routes, country, device, OS, source) | ✅ Basic |
| Project page → Metadata tab (scrapes OG tags) | ✅ |
| Project page → Analytics tab: 2 KPI cards, a 5-day chart, top pages, devices | ✅ Partial |
| Settings → Logs (admin-written), bug report form | ✅ |

### Broken, missing or risky
**Security (must fix)**
1. **IDOR:** `getDomainAnalytics(domain)` has no owner check, so any signed-in user can open `/projects/<anyone's-domain>` and read that site's analytics.
2. `/api/track` returns the full error `details: String(error)` to the public and logs the entire payload (including the user agent) on every hit. No rate limiting, though `rate-limiter-flexible` is installed and unused.
3. `url.includes(domain)` origin check is spoofable (for example `evil.com/?x=mysite.com`). There is no payload validation (zod is installed but not used here).
4. `next.config` allows images from **any** host (`hostname: "**"`), and the metadata scraper fetches any URL server-side (SSRF risk).
5. The `redirect()` callback in `auth.ts` always returns `/signin`, which breaks post-login redirects.
6. Admin check uses `role !== "admin"` while the default role is `"USER"` (case mismatch, so it's effectively dead code).

**Data and correctness**
7. Only aggregated counters are stored; raw events are thrown away. As a result there are **no date ranges, no % change (the UI shows a hard-coded "↑ %"), no bounce rate, no session duration, no real-time view**.
8. Rich events the script already sends (custom events, scroll depth, perf, outbound, forms, UTM campaign) are **silently dropped**.
9. 7 sequential DB upserts per hit, with no transaction or batching, means slow ingestion and race conditions.
10. "Unique visitors" actually counts `session_start` events, not unique visitors.
11. Country, OS and source data are collected but **never displayed**.
12. Hard-coded `analytics-code.vercel.app` endpoint in the script and in `layout.tsx`, so it isn't portable.

**Unfinished UI**
13. Project → **Issues** tab: "Under Construction".
14. Settings has no real account settings (profile, delete account, API keys).
15. Chart is limited to the last 5 days with no range picker.
16. No light theme (`next-themes` is installed but not wired up), and no command palette or keyboard navigation.

**Production readiness**
17. No `.env.example`, no README setup docs, no Dockerfile for the app, no CI, **zero tests**, `console.log` in middleware on every request, no error/not-found pages, no security headers, no health check.

---

## 2. Target: what "complete & advanced" means here

### A. Security and correctness fixes (Phase 1)
- Owner-scoped data access everywhere (fix the IDOR) and a `requireProjectOwner()` helper.
- Zod validation on every API route and server action.
- Proper origin check: compare the parsed `URL.hostname` against the project domain, allowing `www.` and subdomains.
- Rate limiting on `/api/track` (per IP plus project) and on auth'd mutations.
- SSRF guard on the metadata scraper (block private IP ranges, 5s timeout, size cap), plus a tightened `images.remotePatterns`.
- Fix the auth redirect callback, role casing and seed admin via env.
- Security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy) in `next.config`.
- Remove noisy logs and replace them with a tiny structured logger.

### B. Data layer upgrade (Phase 2)
- **New `Event` table** storing raw events: `projectId, type, name, path, referrer, source, utm*, country, region, city, device, os, browser, visitorHash, sessionId, duration, props(JSON), createdAt`, indexed on `(projectId, createdAt)`.
- **Privacy-friendly unique visitors:** `visitorHash = sha256(dailySalt + ip + ua + domain)`, the cookieless approach Plausible uses. There's no PII, and the salt rotates daily.
- Ingestion in **one transaction**: insert the event, then update the existing aggregate tables (kept for fast totals).
- Query layer with **date range** (24h / 7d / 30d / 90d / custom), **period-over-period % change**, bounce rate, average session duration, pages per session.
- `sendBeacon` sends `text/plain`, so the route handles both content types.
- Make the script endpoint configurable: derive it from `scriptElement.src` origin, so there's no hard-coding.
- Add `prisma migrate` migrations (currently schema-only) and a **seed script** that generates 90 days of realistic demo data. This makes the dashboard demo-able, which suits a portfolio.

### C. New features (Phase 3)
| Feature | Notes |
|---|---|
| **Real-time "live visitors" counter** | Events in the last 5 min, polled every 10s (SSE optional), with a pulsing dot |
| **Date range picker + comparison** | Real % deltas replace the fake "↑ %" |
| **Full breakdown panels** | Pages, Referrers/Sources, UTM campaigns, Countries (with flags), Devices, OS, Browsers, each with a "view all" modal |
| **World map** | Choropleth of visitors by country (`react-simple-maps`, lightweight SVG) |
| **Custom events & goals** | Show the events already sent via `your_tracking.event(...)`; define goals with conversion rates |
| **Web Vitals / Performance tab** | Uses perf data the script already sends (load time, DOM ready, TTFB) |
| **Engagement tab** | Scroll-depth funnel, outbound link clicks, file downloads |
| **Issues tab (replaces "Under Construction")** | Automated site health: missing meta/OG tags, slow pages (from perf events), 404 paths, a script-not-detected check |
| **Public shareable dashboards** | Toggle per project, giving a read-only `/share/<token>` link |
| **CSV / JSON export** | Of any date range |
| **Command palette (⌘K)** | Jump to projects, switch range, toggle theme |
| **Settings: Account** | Profile, light/dark theme, delete account (with confirmation), API key for read-only stats API |
| **Public stats API** | `GET /api/v1/stats?projectId&range` with API-key auth |
| **Install verification** | A "Verify installation" button that checks whether the script is live on the domain |

_Stretch (only if time allows):_ email weekly digest, team members per project, funnel builder.

### D. UI redesign: focused, not a total rewrite (Phase 4)
Keep the layout structure and components; restyle the visual system.

**Design direction: "Aurora Noir".** A deep ink background with layered, slowly drifting aurora gradients and glass panels, plus a multi-hue data palette so each metric has its own identity.

- **Colour system** (CSS variables, light and dark):
  - Base: ink `#07070B`, surface `#0E0E16`, glass `rgba(255,255,255,0.04)` with backdrop-blur and a 1px gradient border
  - Accents: **Electric Violet** `#8B5CF6` (primary), **Aqua** `#22D3EE`, **Coral** `#FB7185`, **Lime** `#A3E635`, **Amber** `#FBBF24`
  - Each metric gets a fixed hue: Visitors = aqua, Views = violet, Bounce = coral, Duration = amber, Live = lime
  - A light theme with the same hues at adjusted lightness (checked for WCAG AA contrast)
- **Typography:**
  - Display: **Clash Display** or **Instrument Serif** italic for hero headlines (already referenced in CSS but never loaded)
  - UI: **Satoshi** (already in the repo, unused); replaces Geist
  - Numbers / code: **JetBrains Mono** with tabular figures for KPIs
- **Motion graphics** (Framer Motion, plus a GSAP-free approach to stay light):
  - Hero: animated aurora mesh background, word-by-word headline reveal, a **live animated mini-dashboard mock** (counting numbers, a drawing chart line) replacing the static PNG
  - Scroll-triggered section reveals, spotlight cursor on feature cards (the `flashlight-wrapper` already exists), a bento grid for features
  - Dashboard: **count-up KPI numbers**, chart lines that draw on load, staggered card entrance, a shared-layout tab indicator, a pulsing live dot, skeleton shimmer, hover lift and glow on cards
  - Page transitions between dashboard routes
  - All motion respects `prefers-reduced-motion`
- **Specific screens restyled:** landing (hero, features as a bento grid, FAQ, CTA, footer), sign-in (split screen with aurora), sidebar (glass, active-route glow), projects grid (cards with favicon, sparkline and live count), project detail (KPI strip, big chart, breakdown grid, map), settings.

### E. Production grade and deployable (Phase 5)
- **Tests:**
  - Vitest unit tests: visitor hashing, origin validation, date-range math, % change, UA parsing, zod schemas
  - Integration tests for `/api/track` and project API (against a test Postgres via Docker)
  - Playwright E2E: landing renders, auth redirect, demo dashboard renders with seeded data, tracking script → event appears
- **Quality gates:** `tsc --noEmit`, ESLint, Prettier, and `next build` all pass. Fix the husky / lint-staged config (it currently only matches js/json).
- **CI:** GitHub Actions running install → typecheck → lint → test → build, with a Postgres service.
- **Deploy:**
  - Multi-stage **Dockerfile** (Next `output: "standalone"`), a `docker-compose.yml` running app + Postgres, and a `/api/health` endpoint
  - Vercel-ready: `vercel.json` not needed, but a `postinstall` prisma generate step plus migration deploy docs
  - `.env.example` with every variable documented and validated at boot with zod (`src/env.ts`)
- **Error handling:** `error.tsx`, `not-found.tsx`, `global-error.tsx`, toast on failed actions.
- **SEO and a11y:** per-page metadata, sitemap and robots, focus rings, ARIA on tabs and charts, keyboard navigation.
- **README rewrite:** features, screenshots, architecture diagram, local setup, deploy guide, tracking-script docs.
- Dependency bump to latest patch versions (Next 15.x, NextAuth v5) and a check for known vulnerabilities.

---

## 3. Model switching (how I'll split the work)
| Task type | Model |
|---|---|
| Architecture, schema design, security fixes, UI/motion design, tricky debugging | **Opus 5.5** (current) |
| Bulk mechanical work: writing tests, zod schemas, README, CI/Docker config, repetitive component restyles | **Sonnet 5.5** |
| Read-only sweeps: lint triage, finding all usages, verifying build output | **Haiku 5.5** (via sub-tasks) |

I'll tell you each time I switch.

---

## 4. Execution order & checkpoints
| # | Phase | Est. effort | Checkpoint you'll see |
|---|---|---|---|
| 0 | Setup: `git init` + first commit (so every change is reviewable/revertible), `.env.example`, local Postgres via Docker, install deps, confirm current build | S | App runs locally |
| 1 | Security & correctness fixes | M | List of fixes + tests |
| 2 | Data layer (Event table, migrations, hashing, query layer, seed) | L | Seeded demo dashboard with real numbers |
| 3 | New features | XL | Each feature demoed in the browser |
| 4 | UI redesign | L | Screenshots before/after |
| 5 | Tests, CI, Docker, docs | M | Green test run + `next build` + `docker compose up` |

**Visual check:** after Phases 2–4 I'll run the app in the built-in browser and send screenshots.

---

## 5. What I need from you
1. **Google OAuth credentials** (`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`) in a `.env` file, which you add yourself. Without them I'll add a **dev-only credentials "demo login"** (disabled in production) so the dashboard can be tested locally.
2. **Database:** local Docker Postgres (already in `docker-compose.yml`), or a hosted Neon/Supabase URL for deploy.
3. **Deploy target:** Vercel (easiest) or Docker/VPS. I'll make both work, but I'll only actually deploy with your go-ahead.
4. OK to run `git init` here (the folder isn't a git repo yet).

<div align="center">

<img src="public/logo.svg" width="72" height="72" alt="Lumora logo" />

# Lumora

**Privacy-first, real-time web analytics you fully own.**

Cookieless visitor counting · live visitors · goals & custom events · Web Vitals · site-health checks · public share links · stats API

![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2d3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/license-AGPL--3.0-8b5cf6)

[Live site](https://lumora-analytics.vercel.app) · [Case study](docs/CASE_STUDY.md) · [Agent scores](https://lumora-analytics.vercel.app/results)

</div>

**When a website breaks, Lumora emails its owner and an AI agent works out why.** On 30 simulated incidents the agent found the right cause in **28**, against 18 for a script without AI. The [case study](docs/CASE_STUDY.md) covers the decisions, the results and what went wrong.

> Lumora began as a fork of [Weblytics](https://github.com/Mihir2423/analytics) by Mihir. See [Credits](#credits).

![Lumora landing page](docs/screenshots/landing.png)

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Incident agent](#incident-agent)
- [Local setup](#local-setup)
- [Environment variables](#environment-variables)
- [Adding the tracker to a website](#adding-the-tracker-to-a-website)
- [Stats API](#stats-api)
- [Scripts](#scripts)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Security & privacy](#security--privacy)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)
- [License](#license)

---

## Features

| Area               | What you get                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Incidents**      | Watches your sites, opens an incident when one goes down or its traffic looks unusual, and lets an [AI agent](#incident-agent) explain why.                                                      |
| **Overview**       | Unique visitors, pageviews, bounce rate, visit duration and views per visit, each compared with the previous period. Interactive traffic chart with a ghosted previous-period line.              |
| **Date ranges**    | 24 h, 7 d, 30 d, 90 d, 12 months or a custom range (stored in the URL, so views are shareable).                                                                                                  |
| **Real-time**      | "Online now" badge and live panel (last 5 minutes, refreshed every 10 s).                                                                                                                        |
| **Breakdowns**     | Top pages, sources/referrers, UTM campaigns, countries (with a world map), devices, operating systems and browsers. Each card has a searchable "view all" dialog.                                |
| **Events & goals** | Track custom events from your site with `window.lumora.event(...)`; turn any event or page into a goal and see conversion rates.                                                                 |
| **Engagement**     | Scroll-depth funnel, outbound-link clicks and form submissions.                                                                                                                                  |
| **Performance**    | Real-user page-load timings (median and p75) with gauges.                                                                                                                                        |
| **Site health**    | One-click check: site reachable, script installed, `data-domain` matches, data received in the last 24 h, plus SEO basics (title, description, OG image, favicon, viewport, `lang`, one `<h1>`). |
| **Sharing**        | Toggle a public, read-only share link per project (`/share/<token>`); regenerate it at any time. `/demo` opens the first public project.                                                         |
| **Export**         | Download raw events as CSV or JSON (with spreadsheet formula-injection protection).                                                                                                              |
| **Stats API**      | Read-only `GET /api/v1/stats` using hashed API keys created in Settings.                                                                                                                         |
| **UX**             | ⌘K / Ctrl K command palette, dark and light themes, motion that respects `prefers-reduced-motion`, responsive layout.                                                                            |
| **Privacy**        | No cookies and no stored IP addresses. Visitors are counted with a daily-rotating salted hash. Do Not Track and Global Privacy Control are honoured.                                             |

## Screenshots

| Landing                                       | Projects                                         |
| --------------------------------------------- | ------------------------------------------------ |
| ![Landing page](docs/screenshots/landing.png) | ![Projects grid](docs/screenshots/projects.png)  |
| **Dashboard (light)**                         | **Dashboard (dark)**                             |
| ![Dashboard](src/assets/dashboard-light.png)  | ![Dark dashboard](src/assets/dashboard-dark.png) |

## Tech stack

- **Framework:** Next.js 15 (App Router, React Server Components, route handlers), React 19, TypeScript
- **Data:** PostgreSQL 16 with Prisma 6. Statistics are computed with parameterised raw SQL (`Prisma.sql`) over a raw `Event` table.
- **Auth:** NextAuth (Auth.js) v5 with JWT sessions: Google OAuth, plus a passwordless demo login that only works in development
- **UI:** Tailwind CSS, shadcn/ui (Radix), Framer Motion, Recharts, cmdk, d3-geo + TopoJSON for the world map
- **Design system "Lamplight":** ink on paper with one accent (lamp yellow), solid outlines, hard offset shadows on anything pressable, light and dark themes. Satoshi for everything, JetBrains Mono for code. Tokens live in `src/app/globals.css`
- **Quality:** Vitest (unit + integration against a seeded database), Playwright, ESLint, Prettier, Husky + lint-staged

## Architecture

The full diagram is in [`docs/architecture.excalidraw`](docs/architecture.excalidraw). Open it at [excalidraw.com](https://excalidraw.com) (_File → Open_) or with the VS Code _Excalidraw_ extension. It is generated from [`scripts/gen-architecture.mjs`](scripts/gen-architecture.mjs). After editing the script, run `pnpm diagram`.

```mermaid
flowchart LR
  subgraph Clients
    S[Tracked website<br/>tracking-script.js]
    U[Dashboard user]
    P[Public viewer]
    K[API consumer]
  end
  subgraph Next.js
    MW[middleware.ts<br/>JWT check]
    T[/POST /api/track/]
    PG[Pages: /projects, /projects/:site,<br/>/settings, /share/:token]
    API[/api/project/*, /api/keys,<br/>/api/v1/stats/]
  end
  subgraph Domain
    L[lib: visitor hash, UA, geo,<br/>rate limit, SSRF-safe fetch]
    D[data-access/stats.ts<br/>raw SQL]
  end
  DB[(PostgreSQL)]
  S -- sendBeacon --> T --> L --> DB
  U --> MW --> PG --> D --> DB
  P --> PG
  K -- Bearer lm_… --> API --> D
  PG --> API
```

**How a pageview flows:**

1. The tracker sends a small JSON beacon to `/api/track`.
2. The route validates it with zod, checks that the page's hostname matches the project domain, drops bots and enforces a per-IP rate limit.
3. It computes a cookieless visitor hash: `sha256(daily salt | ip | user-agent | domain)`. The salt rotates every UTC day and the IP address is never stored.
4. It writes an `Event` row and updates the legacy aggregate tables in a single transaction.
5. Dashboards read only from `data-access/stats.ts`, which runs indexed aggregate queries.

## Incident agent

Lumora watches your websites. When one stops answering, or its traffic is far from normal, it opens an incident, emails you, and lets an AI agent work out why.

```mermaid
flowchart LR
  S[Scheduler<br/>monitor/] --> M[Rules<br/>uptime, traffic]
  M -->|opens| I[(Incident)]
  I --> E[Email]
  I --> N[Next.js]
  N -->|run token, model, key| A[LangGraph agent<br/>agent/]
  A -->|5 read-only tools| N
  A -->|steps, report| N
```

Inside the agent, the graph is a loop with a check at the end:

```mermaid
flowchart LR
  T[investigate] -->|needs data| U[act: run tools] --> T
  T -->|submits a report| V[verify]
  V -->|claim not backed by its source| T
  V -->|all claims match| D[done]
```

**Design decisions**

- **Rules detect, AI explains.** Detection is plain code: two failed checks in a row, or traffic compared with the same hour in earlier weeks. Alerts still go out if the AI provider is down or no key is set.
- **Claims are checked by code.** Each claim must name the tool result it came from, and its numbers must appear there. If not, the report goes back to the model. After two failed attempts, unproven claims are removed and confidence drops to low. This checks figures, not reasoning, so the cause is still the model's judgement.
- **The agent holds no database access.** It gets a signed pass that lasts 10 minutes and covers one site and one investigation. All tools are read-only and run inside Lumora.
- **Memory (RAG).** Owners write what fixed an incident, and keep runbooks. The agent searches both, links the ones it used, and must confirm the cause with live data. More in [Memory](#memory).
- **Bring your own key.** Users pick any provider and model in Settings → AI models: Claude, OpenAI, Gemini, OpenRouter, Groq, Mistral, xAI, or any service that follows OpenAI's chat format. The model must support tools. Keys are encrypted with AES-256-GCM, bound to their owner, and never shown, logged or put in the step history. The agent service receives the key for the length of one run.
- **Spending limit.** The agent checks the remaining monthly budget before each model call. Costs are estimates from list prices, or from the prices the user enters for other models.
- **Custom addresses are untrusted too.** They must use `https`, and both services refuse to connect to private networks or follow redirects, so a key can't be forwarded and internal services can't be reached.
- **Site text is untrusted.** Page names and referrers can contain instructions aimed at the model. It's told to treat them as data, and it has nothing to misuse: no write tools, and no address outside your own site.

### Memory

The agent's `search_memory` tool finds past fixes and runbooks by meaning:

- **Storage:** 384-number vectors in Postgres with `pgvector`. Each search compares one owner's notes exactly, so it needs no vector index and can't return another owner's.
- **Search model:** `bge-small-en-v1.5`, a small open-source model that runs inside the agent service. Users need no extra key. Its files are pinned to one version and checked by SHA-256.
- **Error codes** such as `ENOTFOUND` are also matched exactly and listed first.
- **If the agent service is down,** notes are still saved and found by plain word search. They get their vectors on the next search.
- **Numbers never come from memory.** Visitor counts are always SQL queries. RAG is only for text.

`pnpm eval:retrieval` measures the real search on 40 labelled questions about 16 notes. These are the 20 questions kept aside while choosing the settings:

| Search            | Right note first | Right note in top 4 | Stays quiet when nothing fits |
| ----------------- | ---------------- | ------------------- | ----------------------------- |
| Words only        | 25%              | 50%                 | 0 of 4                        |
| Meaning (shipped) | 69%              | 88%                 | 3 of 4                        |

It's a small set written by the project's own author, so treat it as a check against getting worse, not as proof of accuracy elsewhere. It did change the design: ranking both searches together, the usual advice, put the right note first less often (56%) than meaning alone.

### How good is it?

`agent/evals/` runs the real graph, prompt, tools and fact checker on **30 simulated incidents** with known causes: outages, traffic spikes and visits that stopped. Scores appear at `/results`.

- **Fixed rules decide the score,** not another AI. The agent names a cause type and the scorer compares it.
- **With and without memory,** to show whether RAG helps. Five incidents have a fix the owner wrote down before, such as "restart the service called kiln-web", which can't be guessed. Two of the five can sometimes be met with general advice, so read that column loosely.
- **Traps:** two incidents come with an old note about the same symptom and a different cause.
- **Honesty:** one incident can't be explained by the data, and being sure about it counts as wrong.

```bash
pnpm eval:agent                          # the scripted baseline, free

# A real model. Spends your money: --budget stops it (default $2)
EVAL_API_KEY=... pnpm eval:agent --provider anthropic --model claude-opus-5-6 \
  --input-price 4 --output-price 20 --budget 3
```

**A run can be split over several days,** for keys with a daily limit. Finished incidents are saved in `evals/progress/`, short limits are waited out, and a daily limit stops the run. The same command continues the next day. An incident cut off by a limit is run again, never marked wrong, and waiting doesn't count towards the time shown. If the agent's code changes in between, the run has to start over (`--restart`), so a score never mixes two versions. The key's per-minute limit matters more: some investigations send over 8,000 tokens a minute, so Groq's free plan can't finish every incident.

The scripted baseline, which only looks at whether the site loads, gets **18 of 30**. That is the floor.

| December 2026         | Right cause | With memory  | Sure but wrong | Passed on a known fix | Cost each |
| --------------------- | ----------- | ------------ | -------------- | --------------------- | --------- |
| Gemini 3.5 Flash-Lite | 27 of 30    | **28 of 30** | 2              | 5 of 5 (2 without)    | $0.004    |
| Script, no AI         | 18 of 30    | 18 of 30     | 0              | 0 of 5                | free      |

- **Memory helped with fixes, not clearly with causes.** One extra right answer in a single run could be chance.
- **It got every outage right.** Both misses with memory were traffic spikes: a scraper it took for a campaign, and the one that can't be explained, where it should have said so.
- **The fact checker earned its place.** It sent back 20 unsupported statements across the 60 runs, before an owner would have seen them.
- **Limits:** one run per incident, one small model, and incidents written by the project's own author.

**Try it without a key:** set `AGENT_PRACTICE_MODEL="true"`, start the agent (step 6 below), and choose **Practice (no key)** in Settings → AI models. It runs the real tools on real data, but follows a script instead of an AI model.

## Local setup

### Prerequisites

| Tool           | Version                   | Notes                                                                            |
| -------------- | ------------------------- | -------------------------------------------------------------------------------- |
| Node.js        | ≥ 20 (22 LTS recommended) |                                                                                  |
| pnpm           | 10                        | `corepack enable` or `npm i -g pnpm`                                             |
| Docker Desktop | any recent                | runs the local PostgreSQL. You can also use your own Postgres 14+ with pgvector. |
| Git            |                           |                                                                                  |

### 1. Clone and install

```bash
git clone <your-repo-url> lumora
cd lumora
pnpm install          # also runs `prisma generate`
```

### 2. Configure the environment

```bash
cp .env.example .env
```

Then set at least `AUTH_SECRET`:

```bash
npx auth secret       # or: openssl rand -base64 32
```

The defaults already point to the Docker database and enable the local demo login, so Google keys are **optional** for local development.

### 3. Start PostgreSQL

```bash
pnpm db:up            # docker compose up -d --wait db  → Postgres 16 + pgvector on localhost:5439
```

### 4. Create the schema and load demo data

```bash
pnpm db:migrate       # prisma migrate deploy
pnpm db:seed          # demo user + 3 projects with ~90 days of realistic traffic
```

The seed takes a few minutes. It creates `demo@lumora.local` with _Aurora Docs_, _Pixel Bakery_ and _Personal Portfolio_, and makes _Aurora Docs_ public so `/demo` works. Use `SEED_DAYS=30 pnpm db:seed` for a faster seed.

### 5. Run the app

```bash
pnpm dev
```

Open <http://localhost:3000>, click **Get started**, then **Continue with demo account**.

> **Tip:** the first page load in dev mode compiles on demand and can be slow on Windows. Run `pnpm build && pnpm start` for a fast, production-like experience. The demo login is disabled in production builds, so sign in with Google or open `/demo` there.

### 6. (Optional) Incident agent

You need [uv](https://docs.astral.sh/uv/getting-started/installation/). Fill in `AI_KEYS_SECRET`, `AGENT_SECRET` and `CRON_SECRET` in `.env`, each with its own random value, then:

```bash
pnpm agent:setup      # once: installs Python 3.12 and the packages
pnpm agent            # in a second terminal, next to the app
```

Go to **Settings → AI models** to choose a model, then to **Incidents** to turn on alerts for a site.

### 7. (Optional) Google sign-in

1. Create OAuth credentials in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (type: _Web application_).
2. Add the authorised redirect URI `http://localhost:3000/api/auth/callback/google`.
3. Put the values in `.env` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, then restart the app.

### 8. Track your own local site (optional)

Create a project whose domain is, for example, `localhost:5173`. Then add the snippet below to that site and check the **Site health** tab.

## Environment variables

| Variable                                | Required   | Description                                                                                  |
| --------------------------------------- | ---------- | -------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                          | ✅         | PostgreSQL connection string                                                                 |
| `AUTH_SECRET`                           | ✅         | Secret for signing session JWTs and the daily visitor-hash salt                              |
| `AUTH_URL`                              | ✅ in prod | Public URL of the app, no trailing slash                                                     |
| `AUTH_TRUST_HOST`                       |            | `true` behind a proxy or on Vercel                                                           |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | prod       | Google OAuth. The Google button is hidden when these are unset.                              |
| `ENABLE_DEMO_LOGIN`                     |            | `true` enables the passwordless demo login. Always off when `NODE_ENV=production`.           |
| `ADMIN_EMAILS`                          |            | Comma-separated emails that get the `ADMIN` role (can view logs)                             |
| `NEXT_PUBLIC_APP_URL`                   | ✅         | Base URL used in install snippets                                                            |
| `NEXT_PUBLIC_SELF_TRACK_DOMAIN`         |            | Track this dashboard with itself (the domain must exist as a project)                        |
| `NEXT_PUBLIC_SOURCE_URL`                |            | Link to your source code, shown in the footer (AGPL-3.0 §13)                                 |
| `AI_KEYS_SECRET`                        | agent      | Encrypts users' AI provider keys. Changing it makes saved keys unreadable.                   |
| `AGENT_URL` / `AGENT_SECRET`            | agent      | Where the Python service runs, and the secret both sides share (16+ characters)              |
| `LUMORA_URL`                            | agent      | Set on the **agent service**: where it finds Lumora                                          |
| `CRON_SECRET`                           | alerts     | Lets the scheduler call `/api/cron/monitor`                                                  |
| `RESEND_API_KEY` / `ALERT_FROM_EMAIL`   | email      | Sends alert emails. Without it, alerts only show in the app.                                 |
| `AGENT_PRACTICE_MODEL`                  |            | `true` offers the scripted practice model. Set it on both services; leave off in production. |

Variables are validated at startup by [`src/lib/env.ts`](src/lib/env.ts), so a misconfiguration fails fast with a clear message.

## Adding the tracker to a website

```html
<script
  defer
  data-domain="example.com"
  src="https://your-lumora-host/tracking-script.js"
></script>
```

- Pageviews (including single-page-app navigations), sessions, scroll depth, outbound clicks, form submits and load performance are captured automatically.
- To send to a different collector, add `data-api="https://collector.example.com/api/track"`.
- Custom events:

```js
window.lumora.event("signup"); // event named "signup"
window.lumora.event("cta", "Start free trial"); // category + action (name = action)
```

`window.your_tracking` is kept as an alias for older installs.

## Stats API

1. Create a key in **Settings → API keys**. It is shown only once and stored as a SHA-256 hash.
2. Call the API:

```bash
curl -H "Authorization: Bearer lm_xxxxxxxx" \
  "http://localhost:3000/api/v1/stats?domain=docs.aurora-demo.dev&range=30d&breakdown=page,source"
```

| Query param | Values                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------ |
| `domain`    | a project domain you own                                                                         |
| `range`     | `24h`, `7d`, `30d`, `90d`, `12m`                                                                 |
| `breakdown` | comma list of `page, source, referrer, campaign, medium, country, device, os, browser, language` |

## Scripts

| Command                     | What it does                                                         |
| --------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                  | Start the dev server                                                 |
| `pnpm build` / `pnpm start` | Production build / serve                                             |
| `pnpm typecheck`            | `tsc --noEmit`                                                       |
| `pnpm lint`                 | ESLint (Next + TypeScript rules)                                     |
| `pnpm test`                 | Vitest unit + integration tests (integration needs the seeded DB)    |
| `pnpm test:unit`            | Unit tests only (no database needed)                                 |
| `pnpm test:e2e`             | Playwright end-to-end tests against a running server                 |
| `pnpm docker:up`            | Build and run the full stack (Postgres + migrations + app) in Docker |
| `pnpm agent:setup`          | Install the Python agent                                             |
| `pnpm agent`                | Start the agent service on port 8000                                 |
| `pnpm agent:test`           | Agent tests (pytest, no key needed)                                  |
| `pnpm eval:agent`           | Score the agent on 30 simulated incidents                            |
| `pnpm eval:retrieval`       | Measure memory search (needs the agent running)                      |
| `pnpm db:up`                | Start Postgres in Docker                                             |
| `pnpm db:migrate`           | Apply Prisma migrations                                              |
| `pnpm db:seed`              | Load demo data                                                       |
| `pnpm db:studio`            | Browse the database in Prisma Studio                                 |
| `pnpm diagram`              | Regenerate `docs/architecture.excalidraw`                            |
| `pnpm format`               | Prettier                                                             |

## Testing

```bash
pnpm db:up && pnpm db:migrate && pnpm db:seed   # once
pnpm test                                       # unit + integration (Vitest)

pnpm build && pnpm start                        # in one terminal
pnpm test:e2e                                   # in another (Playwright)
```

| Suite       | Location            | What it covers                                                                                                                                                                                                                                                             |
| ----------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | `tests/unit`        | Domain normalisation, hostname matching, the SSRF private-IP guard, user-agent parsing, the bot filter, visitor hashing and date ranges                                                                                                                                    |
| Integration | `tests/integration` | The stats layer (summary, time series, breakdowns, live, events, performance) against the seeded database                                                                                                                                                                  |
| End-to-end  | `tests/e2e`         | Public pages and `/demo`, auth redirects, security headers, tracking ingestion (valid, spoofed, bot, malformed), dashboard tabs and date ranges, the command palette, project CRUD, settings (theme and API keys with the `/api/v1/stats` round trip), and CSV/JSON export |

| Agent | `agent/tests` | The LangGraph loop: claim checking, corrections, spending and turn limits, unknown tools, authentication, and keys never appearing in errors |

- Production builds have no demo login, so the E2E suite signs in by minting a session cookie with `AUTH_SECRET` (see `tests/e2e/fixtures.ts`).
- To have Playwright start the server itself, set `E2E_START_SERVER=1`. To test another URL, set `E2E_BASE_URL`.

### Continuous integration

`.github/workflows/ci.yml` runs four jobs on every push and pull request:

1. **quality:** typecheck, lint and unit tests.
2. **e2e:** a Postgres 16 service, migrations, a 60-day seed, integration tests, a production build, then the Playwright suite. The HTML report is uploaded if anything fails.
3. **agent:** lints and tests the Python service and builds its image.
4. **docker:** builds the runner image with layer caching and smoke-tests that the container boots and its health check reports the database.

## Project structure

```
├─ .github/workflows/        ci.yml
├─ agent/                    Python service: LangGraph agent (graph, tools, report check), tests
├─ monitor/                  Cloudflare Worker that triggers the checks
├─ docs/                     architecture.excalidraw, screenshots
├─ prisma/                   schema.prisma, migrations/, seed.ts
├─ public/                   logo.svg, tracking-script.js
├─ scripts/                  gen-architecture.mjs
├─ src/
│  ├─ app/
│  │  ├─ (landing)/          marketing page
│  │  ├─ (auth)/signin/      sign-in
│  │  ├─ (root)/             authenticated app: projects, dashboard, settings
│  │  ├─ share/[token]/      public read-only dashboard
│  │  ├─ demo/               redirect to the public demo project
│  │  └─ api/                track, project/*, keys, v1/stats, auth, health, account …
│  ├─ components/
│  │  ├─ dashboard/          KPI strip, chart, breakdowns, map, insights, health, setup
│  │  ├─ motion/             Reveal, CountUp, LiveDot
│  │  └─ ui/                 shadcn/ui primitives
│  ├─ data-access/           database queries (stats.ts, projects.ts)
│  ├─ use-cases/             application logic (dashboard.ts, projects.ts)
│  ├─ lib/                   env, api helpers, validation, rate limit, safe fetch, visitor hash, geo
│  ├─ config/                site.ts (branding), nav, FAQ, sidebar
│  ├─ auth.ts / auth.config.ts / middleware.ts
└─ tests/                    unit/, integration/, e2e/
```

**Rebranding:** the product name lives in [`src/config/site.ts`](src/config/site.ts) and the logo in `public/logo.svg` (also `src/app/icon.svg`).

## Security & privacy

- **Owner scoping:** every project query is scoped to the signed-in owner. Public data is only reachable through an unguessable share token.
- **Ingestion hardening:**
  - zod schema validation and a 16 KB body cap
  - hostname checks against the project domain, so `evil.com/?x=yoursite.com` is rejected
  - bot filtering and a per-IP rate limit
  - generic error messages, and payloads are never logged
- **SSRF guard:** site-health and metadata fetches block private, loopback and link-local addresses on every redirect, with a 6-second timeout and a 1.5 MB cap.
- **Headers:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`.
- **API keys:** only SHA-256 hashes are stored, and each user can have at most 10 keys.
- **Privacy:** no cookies are set by the tracker, IP addresses are never stored, the visitor hash salt rotates daily, and DNT/GPC are honoured.

> **Rate limiting** is in-memory. That's ideal for a single instance. On multi-instance or serverless deployments, put a shared limiter (for example Redis or Upstash) in front of `/api/track`.

## Deployment

### Vercel

1. Create a managed Postgres database with `pgvector` (Neon and Supabase include it) and set `DATABASE_URL`.
2. Set `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST=true`, the Google keys and `NEXT_PUBLIC_APP_URL`.
3. Leave the build command empty. `vercel.json` runs `vercel-build`, which applies migrations on production deploys, then builds.
4. Add `https://<your-domain>/api/auth/callback/google` to your Google OAuth redirect URIs.

### Incident agent

1. Host `agent/`. On Vercel, create a second project from this repo with the root directory `agent`; FastAPI is detected. Its Dockerfile also runs anywhere that takes a container. Set `AGENT_SECRET` and `LUMORA_URL` there.
2. Give Lumora the same `AGENT_SECRET`, plus `AGENT_URL`, `AI_KEYS_SECRET` and `CRON_SECRET`.
3. Set `LUMORA_URL` in `monitor/wrangler.toml`, then deploy the scheduler:

```bash
cd monitor
npx wrangler login
npx wrangler deploy
npx wrangler secret put CRON_SECRET
```

On a new Cloudflare account, open **Workers & Pages** in the dashboard once first, or the timer can't be created.

It runs every 5 minutes. Every third run is a full check. The ones in between only load each site (`?quick=1`) and leave the database asleep unless a site went down or came back. Full checks every 5 minutes would keep a free Neon database awake and use up its monthly compute.

Any scheduler works, as long as it calls `/api/cron/monitor` with `Authorization: Bearer <CRON_SECRET>`.

### Docker

A multi-stage `Dockerfile` (`deps → builder → migrator → runner`) produces a small, non-root image from Next.js's standalone output. The image has a built-in `HEALTHCHECK`.

**Full stack on one machine** (Postgres, one-shot migrations, then the app on <http://localhost:3000>):

```bash
# AUTH_SECRET must be set, in your shell or in .env (compose reads it)
pnpm docker:up            # docker compose --profile app up --build -d
pnpm db:seed              # optional demo data (compose Postgres is on localhost:5439)
```

**Image only** (bring your own database):

```bash
docker build -t lumora --build-arg NEXT_PUBLIC_APP_URL=https://analytics.example.com .
docker build -t lumora-migrate --target migrator .
docker run --rm -e DATABASE_URL=... lumora-migrate          # apply migrations
docker run -d -p 3000:3000 \
  -e DATABASE_URL=... -e AUTH_SECRET=... -e AUTH_URL=https://analytics.example.com \
  -e AUTH_TRUST_HOST=true -e AUTH_GOOGLE_ID=... -e AUTH_GOOGLE_SECRET=... lumora
```

`NEXT_PUBLIC_*` values are compiled into the client bundle, so pass them as `--build-arg`. All secrets are runtime `-e` variables and are never baked into the image.

### Any Node host

```bash
pnpm install --frozen-lockfile
pnpm db:migrate
NEXT_OUTPUT=standalone pnpm build    # produces .next/standalone
cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/
node .next/standalone/server.js
```

`GET /api/health` returns `200 {"status":"ok"}`, or `503` when the database is unreachable. Use it for uptime checks.

A production server refuses to start without `AUTH_SECRET`, so a misconfigured deploy fails fast instead of signing sessions with nothing.

## Troubleshooting

| Problem                                         | Fix                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| `Can't reach database server at localhost:5439` | Start Docker Desktop, then run `pnpm db:up`                                           |
| Sign-in page shows no buttons                   | Set the Google keys, or `ENABLE_DEMO_LOGIN=true` in development                       |
| Dashboard is empty                              | Run `pnpm db:seed`, or check the project's **Site health** tab                        |
| Tracker requests return 400                     | `data-domain` must match the site's hostname (for example `www.` vs. the bare domain) |
| Build fails with `no direct app page entry`     | A dev server is writing `.next` at the same time. Stop it and rebuild.                |

## Credits

Lumora is a modified version of **[Weblytics](https://github.com/Mihir2423/analytics)**, Copyright (C) 2025 Mihir ([@Mihir2423](https://github.com/Mihir2423)), used under AGPL-3.0. Changes since December 2026 are by Ishwarsing Girase.

| From Weblytics                                                                                                | Added or rebuilt in Lumora                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The starting web app: Google sign-in, projects, the tracking script, basic charts, page metadata and settings | **New:** incident agent, memory search, evaluation, uptime and traffic monitoring, email alerts, stats API, goals, share links, tests and CI. **Rebuilt:** stats and event storage, security, landing page and design |

The first commit in this repository is the original code, so `git diff c708af8 HEAD` shows every change. Claude Code was used as a coding assistant.

## License

[AGPL-3.0](LICENSE), the same licence as the original. If you run a modified version as a public service, publish your source and set `NEXT_PUBLIC_SOURCE_URL`.

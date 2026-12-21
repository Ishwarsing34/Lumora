/**
 * Seeds a demo account with 3 projects and ~90 days of realistic traffic.
 *   pnpm db:seed            (idempotent: wipes & recreates the demo projects' events)
 *   SEED_DAYS=30 pnpm db:seed
 */
import { DeviceType, Prisma, PrismaClient } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";

const prisma = new PrismaClient();
const DAYS = Number(process.env.SEED_DAYS ?? 90);
const DEMO_EMAIL = "demo@weblytics.local";

// deterministic RNG so the demo looks the same every time
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261221);
const pick = <T>(items: readonly (readonly [T, number])[]): T => {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) {
    if ((r -= w) <= 0) return v;
  }
  return items[items.length - 1][0];
};
const int = (min: number, max: number) =>
  Math.floor(min + rand() * (max - min + 1));
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

const COUNTRIES = [
  ["US", 30],
  ["IN", 18],
  ["GB", 8],
  ["DE", 7],
  ["CA", 5],
  ["FR", 4],
  ["BR", 4],
  ["NL", 3],
  ["AU", 3],
  ["JP", 3],
  ["SG", 2],
  ["ES", 2],
  ["SE", 2],
  ["PL", 2],
  ["IT", 2],
  ["NG", 1],
  ["KR", 1],
  ["MX", 1],
  ["ZA", 1],
  ["AE", 1],
] as const;
const DEVICES = [
  ["DESKTOP", 58],
  ["MOBILE", 37],
  ["TABLET", 5],
] as const;
const OS_BY_DEVICE: Record<DeviceType, readonly (readonly [string, number])[]> =
  {
    DESKTOP: [
      ["Windows", 52],
      ["macOS", 33],
      ["Linux", 12],
      ["Chrome OS", 3],
    ],
    MOBILE: [
      ["Android", 58],
      ["iOS", 42],
    ],
    TABLET: [
      ["iOS", 65],
      ["Android", 35],
    ],
  };
const BROWSERS = [
  ["Chrome", 62],
  ["Safari", 18],
  ["Firefox", 8],
  ["Edge", 8],
  ["Opera", 2],
  ["Samsung Internet", 2],
] as const;
const SOURCES = [
  ["direct", 34],
  ["google.com", 30],
  ["github.com", 9],
  ["x.com", 6],
  ["linkedin.com", 5],
  ["news.ycombinator.com", 5],
  ["reddit.com", 4],
  ["dev.to", 3],
  ["bing.com", 2],
  ["duckduckgo.com", 2],
] as const;
const CAMPAIGNS = [
  [null, 85],
  ["launch_week", 6],
  ["newsletter_dec", 5],
  ["producthunt", 4],
] as const;
const LANGS = [
  ["en-US", 45],
  ["en-GB", 10],
  ["en-IN", 12],
  ["de-DE", 7],
  ["fr-FR", 4],
  ["pt-BR", 4],
  ["ja-JP", 3],
  ["es-ES", 3],
] as const;

type ProjectSpec = {
  name: string;
  domain: string;
  description: string;
  baseDaily: number;
  pages: readonly (readonly [string, number])[];
  events: readonly (readonly [string, number])[];
};

const PROJECTS: ProjectSpec[] = [
  {
    name: "Aurora Docs",
    domain: "docs.aurora-demo.dev",
    description: "Developer documentation for the Aurora UI kit.",
    baseDaily: 420,
    pages: [
      ["/", 22],
      ["/getting-started", 16],
      ["/components/button", 9],
      ["/components/chart", 8],
      ["/theming", 7],
      ["/api/reference", 7],
      ["/changelog", 5],
      ["/blog/v3-release", 6],
      ["/pricing", 5],
      ["/examples", 6],
      ["/404", 1],
    ],
    events: [
      ["Copy Snippet", 50],
      ["Signup", 12],
      ["Search", 30],
      ["Download Kit", 8],
    ],
  },
  {
    name: "Pixel Bakery",
    domain: "pixelbakery-demo.shop",
    description: "Online storefront for handmade pixel-art prints.",
    baseDaily: 260,
    pages: [
      ["/", 25],
      ["/shop", 18],
      ["/product/retro-sunset", 10],
      ["/product/neon-city", 9],
      ["/cart", 8],
      ["/checkout", 5],
      ["/about", 4],
      ["/blog/printing-process", 4],
    ],
    events: [
      ["Add to Cart", 40],
      ["Checkout", 14],
      ["Purchase", 9],
      ["Newsletter", 10],
    ],
  },
  {
    name: "Personal Portfolio",
    domain: "portfolio-demo.me",
    description: "My personal site, case studies and resume.",
    baseDaily: 90,
    pages: [
      ["/", 40],
      ["/projects", 20],
      ["/projects/weblytics", 12],
      ["/about", 10],
      ["/resume", 8],
      ["/contact", 6],
    ],
    events: [
      ["Download Resume", 30],
      ["Contact Submit", 8],
    ],
  },
];

async function main() {
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, name: "Demo User" },
  });

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const startDay = new Date(today.getTime() - (DAYS - 1) * 86_400_000);
  const now = Date.now();

  for (const spec of PROJECTS) {
    const project = await prisma.project.upsert({
      where: { domain: spec.domain },
      update: {
        name: spec.name,
        description: spec.description,
        ownerId: user.id,
      },
      create: {
        name: spec.name,
        domain: spec.domain,
        description: spec.description,
        ownerId: user.id,
        isPublic: spec.domain === "docs.aurora-demo.dev",
        shareToken:
          spec.domain === "docs.aurora-demo.dev"
            ? randomBytes(12).toString("base64url")
            : null,
      },
    });
    await prisma.event.deleteMany({ where: { projectId: project.id } });
    await prisma.goal.deleteMany({ where: { projectId: project.id } });

    const rows: Prisma.EventCreateManyInput[] = [];
    let total = 0;
    const flush = async () => {
      if (rows.length) {
        await prisma.event.createMany({ data: rows.splice(0) });
      }
    };

    for (let d = 0; d < DAYS; d++) {
      const day = new Date(startDay.getTime() + d * 86_400_000);
      const dow = day.getUTCDay();
      const weekly = dow === 0 || dow === 6 ? 0.68 : 1;
      const growth = 0.55 + (0.45 * d) / Math.max(DAYS - 1, 1); // steady upward trend
      const spike = rand() < 0.05 ? 1.8 + rand() * 1.5 : 1; // occasional viral days
      const visitors = Math.round(
        spec.baseDaily * weekly * growth * spike * (0.85 + rand() * 0.3),
      );

      for (let v = 0; v < visitors; v++) {
        const country = pick(COUNTRIES);
        const device = pick(DEVICES) as DeviceType;
        const os = pick(OS_BY_DEVICE[device]);
        const browser =
          os === "iOS"
            ? "Mobile Safari"
            : os === "macOS" && rand() < 0.4
              ? "Safari"
              : pick(BROWSERS);
        const source = pick(SOURCES);
        const campaign = pick(CAMPAIGNS);
        const language = pick(LANGS);
        const visitorHash = hash(`${spec.domain}:${d}:${v}`);
        const sessionId = `session-${hash(`${spec.domain}:${d}:${v}:s`).slice(0, 12)}`;

        // diurnal curve: more traffic 13:00–21:00 UTC
        const hour = Math.min(
          23,
          Math.max(0, Math.round(15 + (rand() + rand() + rand() - 1.5) * 9)),
        );
        let t = day.getTime() + hour * 3_600_000 + int(0, 3_599_999);
        if (t > now) continue;

        const bounce = rand() < 0.42;
        const views = bounce ? 1 : int(2, 7);
        const base = {
          projectId: project.id,
          source,
          referrer: source === "direct" ? null : `https://${source}/`,
          utmSource: campaign ? source : null,
          utmMedium: campaign
            ? source === "direct"
              ? "email"
              : "social"
            : null,
          utmCampaign: campaign,
          country,
          device,
          os,
          browser,
          language,
          visitorHash,
          sessionId,
        };

        rows.push({
          ...base,
          type: "session_start",
          path: "/",
          createdAt: new Date(t),
        });
        for (let p = 0; p < views; p++) {
          const path = p === 0 && rand() < 0.5 ? "/" : pick(spec.pages);
          rows.push({
            ...base,
            type: "pageview",
            path,
            title: `${spec.name} – ${path}`,
            createdAt: new Date(t),
          });
          if (p === 0) {
            const slow =
              path === "/blog/v3-release" || path === "/checkout" ? 1.9 : 1;
            rows.push({
              ...base,
              type: "performance",
              path,
              duration: Math.round(
                (600 + rand() * 900 + (device === "MOBILE" ? 700 : 0)) *
                  slow *
                  (rand() < 0.08 ? 3 : 1),
              ),
              createdAt: new Date(t + 1500),
            });
          }
          if (rand() < 0.55)
            rows.push({
              ...base,
              type: "scroll_depth",
              path,
              props: { depth: 25 },
              createdAt: new Date(t + 4000),
            });
          if (rand() < 0.38)
            rows.push({
              ...base,
              type: "scroll_depth",
              path,
              props: { depth: 50 },
              createdAt: new Date(t + 9000),
            });
          if (rand() < 0.22)
            rows.push({
              ...base,
              type: "scroll_depth",
              path,
              props: { depth: 75 },
              createdAt: new Date(t + 15000),
            });
          if (rand() < 0.12)
            rows.push({
              ...base,
              type: "scroll_depth",
              path,
              props: { depth: 90 },
              createdAt: new Date(t + 20000),
            });
          t += int(15, 180) * 1000;
        }

        if (rand() < 0.28) {
          rows.push({
            ...base,
            type: "event",
            name: pick(spec.events),
            path: "/",
            createdAt: new Date(t),
          });
        }
        if (rand() < 0.06) {
          const url = pick([
            ["https://github.com/aurora/ui", 3],
            ["https://x.com/aurora", 1],
            ["https://discord.gg/aurora", 1],
          ] as const);
          rows.push({
            ...base,
            type: "outbound_click",
            path: "/",
            props: { url },
            createdAt: new Date(t),
          });
        }
        if (rand() < 0.03) {
          rows.push({
            ...base,
            type: "download",
            path: "/",
            props: { name: "aurora-kit.zip", file: "/aurora-kit.zip" },
            createdAt: new Date(t),
          });
        }
        rows.push({
          ...base,
          type: "session_end",
          path: "/",
          createdAt: new Date(Math.min(t, now)),
        });

        total++;
        if (rows.length >= 5000) await flush();
      }
    }

    // a handful of "live" visitors in the last few minutes
    for (let i = 0; i < int(3, 9); i++) {
      const device = pick(DEVICES) as DeviceType;
      rows.push({
        projectId: project.id,
        type: "pageview",
        path: pick(spec.pages),
        source: pick(SOURCES),
        country: pick(COUNTRIES),
        device,
        os: pick(OS_BY_DEVICE[device]),
        browser: pick(BROWSERS),
        visitorHash: hash(`${spec.domain}:live:${i}`),
        sessionId: `session-live-${i}`,
        createdAt: new Date(now - int(5, 240) * 1000),
      });
    }
    await flush();

    await prisma.goal.createMany({
      data: spec.events
        .slice(0, 2)
        .map(([name]) => ({
          projectId: project.id,
          name,
          kind: "event",
          value: name,
        })),
      skipDuplicates: true,
    });

    console.log(
      `✔ ${spec.name.padEnd(20)} ${total.toLocaleString()} visitors over ${DAYS} days`,
    );
  }

  const share = await prisma.project.findFirst({
    where: { isPublic: true, ownerId: user.id },
    select: { shareToken: true },
  });
  console.log(
    `\nDemo login: ${DEMO_EMAIL} (use "Continue with demo account" on /signin in dev)`,
  );
  if (share?.shareToken)
    console.log(`Public demo dashboard: /share/${share.shareToken}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

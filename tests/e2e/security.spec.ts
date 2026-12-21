import { expect, test, uid } from "./fixtures";

const DOMAIN = "docs.aurora-demo.dev";
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const payload = (path: string, over: Record<string, unknown> = {}) => ({
  event: "pageview",
  domain: DOMAIN,
  url: `https://${DOMAIN}${path}`,
  path,
  title: "e2e",
  session_id: `e2e-${uid()}`,
  user_agent: BROWSER_UA,
  ...over,
});

test.describe("security & ingestion", () => {
  const paths: string[] = [];
  const newPath = () => {
    const p = `/e2e-${uid()}${uid()}`;
    paths.push(p);
    return p;
  };

  test.afterAll(async ({ prisma }) => {
    if (!paths.length) return;
    const project = await prisma.project.findUnique({
      where: { domain: DOMAIN },
    });
    if (!project) return;
    await prisma.event.deleteMany({
      where: { projectId: project.id, path: { in: paths } },
    });
    // legacy aggregate rows keyed by route
    const analytics = await prisma.analytics.findUnique({
      where: { projectId: project.id },
    });
    if (analytics) {
      await prisma.routeAnalytics.deleteMany({
        where: { analyticsId: analytics.id, route: { in: paths } },
      });
    }
  });

  test("security headers on /", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toBeTruthy();
    expect(h["strict-transport-security"]).toBeTruthy();
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
  });

  test("tracking script is CORS-enabled", async ({ request }) => {
    const res = await request.get("/tracking-script.js");
    expect(res.status()).toBe(200);
    expect(res.headers()["access-control-allow-origin"]).toBe("*");
  });

  test("valid pageview is accepted and stored", async ({ request, prisma }) => {
    const path = newPath();
    const res = await request.post("/api/track", {
      headers: { "Content-Type": "text/plain" },
      data: JSON.stringify(payload(path)),
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).success).toBe(true);
    expect(await prisma.event.count({ where: { path } })).toBe(1);
  });

  test("url on a different host is rejected", async ({ request, prisma }) => {
    const path = newPath();
    const res = await request.post("/api/track", {
      headers: { "Content-Type": "text/plain" },
      data: JSON.stringify(
        payload(path, { url: `https://evil.com/?x=${DOMAIN}` }),
      ),
    });
    expect(res.status()).toBe(400);
    expect(await prisma.event.count({ where: { path } })).toBe(0);
  });

  test("unknown domain returns 404", async ({ request }) => {
    const res = await request.post("/api/track", {
      headers: { "Content-Type": "text/plain" },
      data: JSON.stringify(
        payload(newPath(), {
          domain: "nope-unknown.example.com",
          url: "https://nope-unknown.example.com/",
        }),
      ),
    });
    expect(res.status()).toBe(404);
  });

  test("malformed JSON returns 400", async ({ request }) => {
    const res = await request.post("/api/track", {
      headers: { "Content-Type": "text/plain" },
      data: "{not json",
    });
    expect(res.status()).toBe(400);
  });

  test("bot user agents are ignored", async ({ request, prisma }) => {
    const path = newPath();
    const res = await request.post("/api/track", {
      headers: {
        "Content-Type": "text/plain",
        "User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)",
      },
      data: JSON.stringify(
        payload(path, {
          user_agent: "Googlebot/2.1 (+http://www.google.com/bot.html)",
        }),
      ),
    });
    expect(res.status()).toBeLessThan(500);
    expect(await prisma.event.count({ where: { path } })).toBe(0);
  });
});

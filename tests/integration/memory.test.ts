import prisma from "@/lib/db";
import {
  indexIncident,
  indexRunbook,
  ownsProject,
  searchMemory,
} from "@/use-cases/memory";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.AGENT_SECRET = "integration-test-secret-0123456789";
  process.env.AGENT_URL = "http://agent.invalid";
});

// A toy model with one dimension per topic, so "meaning" is predictable
const TOPICS = [/domain|dns/i, /payment|checkout/i, /certificate|ssl/i];
const vector = (text: string) => {
  const v = new Array(384).fill(0);
  TOPICS.forEach((t, i) => (v[i] = t.test(text) ? 1 : 0));
  if (!v.some(Boolean)) v[383] = 1;
  const length = Math.hypot(...v);
  return v.map((x) => x / length);
};
let agentUp = true;
const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
  if (!agentUp) throw new Error("connection refused");
  const { texts } = JSON.parse(String(init.body)) as { texts: string[] };
  return Response.json({ vectors: texts.map(vector) });
});

const tag = Math.random().toString(36).slice(2, 8);
const owner = { me: "", other: "" };
const site = { shop: "", blog: "", other: "" };

const addSite = async (ownerId: string, name: string) =>
  (
    await prisma.project.create({
      data: { name, domain: `${name}-${tag}.invalid`, ownerId },
    })
  ).id;

beforeAll(async () => {
  for (const who of ["me", "other"] as const) {
    owner[who] = (
      await prisma.user.create({
        data: { email: `memory-${who}-${tag}@test.invalid` },
      })
    ).id;
  }
  site.shop = await addSite(owner.me, "shop");
  site.blog = await addSite(owner.me, "blog");
  site.other = await addSite(owner.other, "other");
});

beforeEach(() => {
  agentUp = true;
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await prisma.project.deleteMany({
    where: { ownerId: { in: Object.values(owner) } },
  });
  await prisma.user.deleteMany({ where: { id: { in: Object.values(owner) } } });
  await prisma.$disconnect();
});

const runbook = async (
  ownerId: string,
  title: string,
  body: string,
  projectId: string | null = null,
) => {
  const r = await prisma.runbook.create({
    data: { ownerId, title, body, projectId },
  });
  await indexRunbook(r.id);
  return `runbook:${r.id}`;
};
const search = async (query: string, projectId = site.shop, except = "") =>
  (
    await searchMemory({
      ownerId: owner.me,
      projectId,
      query,
      exceptIncidentId: except,
    })
  ).map((m) => m.ref);

it("finds only this owner's notes, and only for the right site", async () => {
  const dns = await runbook(owner.me, "Domain", "Check the DNS records.");
  const pay = await runbook(
    owner.me,
    "Payment",
    "Call the payment provider.",
    site.blog,
  );
  await runbook(owner.other, "Domain secret", "Their DNS password hint.");

  expect(await search("the domain is gone")).toEqual([dns]);
  expect(await search("checkout fails")).toEqual([]);
  expect(await search("checkout fails", site.blog)).toEqual([pay]);
  expect(await search("lunch menu")).toEqual([]);
  expect(await ownsProject(owner.me, site.other)).toBe(false);
}, 30_000);

it("remembers an incident once a fix is written, and forgets on request", async () => {
  const incident = await prisma.incident.create({
    data: {
      projectId: site.blog,
      kind: "site_down",
      title: "blog is down",
      details: { error: "CERT_HAS_EXPIRED" },
    },
  });
  const ref = `incident:${incident.id}`;
  await indexIncident(incident.id);
  expect(await search("ssl certificate")).toEqual([]);

  await prisma.incident.update({
    where: { id: incident.id },
    data: { fix: "Renewed the SSL certificate." },
  });
  await indexIncident(incident.id);
  expect(await search("ssl certificate")).toEqual([ref]);
  // Exact codes match even when the meaning doesn't
  expect(await search("what is CERT_HAS_EXPIRED")).toContain(ref);
  // An incident is never evidence about itself
  expect(await search("ssl certificate", site.blog, incident.id)).toEqual([]);

  await prisma.incident.update({
    where: { id: incident.id },
    data: { fix: null },
  });
  await indexIncident(incident.id);
  expect(await search("ssl certificate")).toEqual([]);
}, 30_000);

it("works by words while the agent service is away, then catches up", async () => {
  agentUp = false;
  const ref = await runbook(owner.me, "Certificate", "Run certbot renew.");
  expect(await search("certbot")).toContain(ref);
  agentUp = true;
  expect(await search("ssl problem")).toContain(ref);
}, 30_000);

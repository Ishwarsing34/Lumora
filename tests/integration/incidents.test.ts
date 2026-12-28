import { POST } from "@/app/api/agent/tools/route";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { issueRunToken } from "@/lib/secret-box";
import { checkProject } from "@/use-cases/monitoring";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.AGENT_SECRET = "integration-test-secret-0123456789";
});
// Tools authenticate with a run token; next-auth doesn't load outside Next.js
vi.mock("@/auth", () => ({ auth: vi.fn() }));

const tag = Math.random().toString(36).slice(2, 8);
let userId = "";
let projectId = "";

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { email: `incident-${tag}@test.invalid`, name: "Incident test" },
  });
  userId = user.id;
  const project = await prisma.project.create({
    data: {
      name: "Broken shop",
      // .invalid never resolves, so this site is always "down"
      domain: `shop-${tag}.invalid`,
      ownerId: userId,
      monitor: { create: { email: false } },
    },
  });
  projectId = project.id;
});

afterAll(async () => {
  await prisma.project.deleteMany({ where: { ownerId: userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

const callTool = (token: string, body: unknown) =>
  POST(
    new Request("http://lumora/api/agent/tools", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    }),
  );

describe("incidents", () => {
  it("opens one incident even when two checks run at once", async () => {
    const results = await Promise.all([
      checkProject(projectId),
      checkProject(projectId),
    ]);
    expect(results.flatMap((r) => r.opened)).toHaveLength(1);
    expect(await prisma.incident.count({ where: { projectId } })).toBe(1);
  }, 40_000);

  it("only serves tools to the running investigation it was issued for", async () => {
    const incident = await prisma.incident.findFirstOrThrow({
      where: { projectId },
    });
    const run = await prisma.agentRun.create({
      data: {
        incidentId: incident.id,
        userId,
        provider: "practice",
        model: "scripted",
      },
    });
    const token = issueRunToken({ runId: run.id, projectId }, env.AGENT_SECRET);
    const history = { tool: "get_history", args: {} };

    const ok = await callTool(token, history);
    expect(ok.status).toBe(200);
    const { result } = await ok.json();
    expect(result.recentChecks.length).toBeGreaterThanOrEqual(2);
    expect(result.recentChecks[0].ok).toBe(false);

    for (const path of ["//evil.test", "/\\evil.test", "https://evil.test"]) {
      const res = await callTool(token, {
        tool: "check_site",
        args: { path },
      });
      expect(res.status).toBe(400);
    }

    expect((await callTool("nope", history)).status).toBe(401);
    const other = issueRunToken(
      { runId: run.id, projectId: "someone-else" },
      env.AGENT_SECRET,
    );
    expect((await callTool(other, history)).status).toBe(403);

    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: "done" },
    });
    expect((await callTool(token, history)).status).toBe(403);
  }, 30_000);
});

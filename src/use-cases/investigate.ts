import "server-only";
import { costOf, findProvider, pricesOf } from "@/lib/ai-models";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { agentEventSchema, KIND_LABEL, readNdjson } from "@/lib/incidents";
import { issueRunToken, open } from "@/lib/secret-box";
import { PublicError } from "@/lib/utils";
import { Prisma, type AgentRun } from "@prisma/client";
import { sendIncidentEmail } from "./alerts";

const STALE_MS = 10 * 60_000;

export async function spentThisMonth(userId: string) {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const { _sum } = await prisma.agentRun.aggregate({
    where: { userId, startedAt: { gte: from } },
    _sum: { costUsd: true },
  });
  return _sum.costUsd ?? 0;
}

/**
 * Creates the run and returns the work to do. Callers hand `execute` to
 * `after()` so the HTTP response doesn't wait for the investigation.
 */
export async function startInvestigation(incidentId: string) {
  if (!env.agentEnabled) {
    throw new PublicError("The AI agent is not set up on this server yet.");
  }
  const incident = await prisma.incident.findUnique({
    where: { id: incidentId },
    include: {
      project: { include: { owner: { include: { aiCredential: true } } } },
    },
  });
  const owner = incident?.project.owner;
  const cred = owner?.aiCredential;
  if (!incident || !owner) throw new PublicError("Incident not found");
  if (!cred) {
    throw new PublicError("Choose a model in Settings → AI models first.");
  }
  const provider = findProvider(cred.provider);
  if (!provider || (!provider.needsKey && !env.AGENT_PRACTICE_MODEL)) {
    throw new PublicError(
      "That provider is no longer available. Pick another.",
    );
  }

  let apiKey = "";
  if (provider.needsKey) {
    try {
      apiKey = open(cred.encryptedKey ?? "", owner.id, env.AI_KEYS_SECRET);
    } catch {
      throw new PublicError("Your saved key can't be read. Add it again.");
    }
  }
  const budget = cred.monthlyLimitUsd - (await spentThisMonth(owner.id));
  if (provider.needsKey && budget <= 0) {
    throw new PublicError("You've reached your monthly spending limit.");
  }

  // Serializable-enough: lock the incident row so two clicks make one run
  const run = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Incident" WHERE id = ${incidentId} FOR UPDATE`;
    await tx.agentRun.updateMany({
      where: {
        incidentId,
        status: "running",
        startedAt: { lt: new Date(Date.now() - STALE_MS) },
      },
      data: {
        status: "failed",
        error: "The investigation stopped unexpectedly.",
        finishedAt: new Date(),
      },
    });
    if (
      await tx.agentRun.findFirst({ where: { incidentId, status: "running" } })
    ) {
      throw new PublicError("An investigation is already running.");
    }
    return tx.agentRun.create({
      data: {
        incidentId,
        userId: owner.id,
        provider: cred.provider,
        model: cred.model,
      },
    });
  });

  const execute = () =>
    runAgent(run, {
      apiKey,
      baseUrl: provider.baseUrl ?? cred.baseUrl,
      prices: pricesOf(cred),
      budgetUsd: provider.needsKey ? budget : 1,
      incident: {
        kind: incident.kind,
        label: KIND_LABEL[incident.kind] ?? incident.kind,
        title: incident.title,
        details: incident.details,
        status: incident.status,
        startedAt: incident.startedAt.toISOString(),
        site: incident.project.name,
        domain: incident.project.domain,
      },
      projectId: incident.projectId,
    });
  return { run, execute };
}

async function runAgent(
  run: AgentRun,
  input: {
    apiKey: string;
    baseUrl: string | null;
    prices: ReturnType<typeof pricesOf>;
    budgetUsd: number;
    incident: Record<string, unknown>;
    projectId: string;
  },
) {
  let seq = 0;
  let usage = { inputTokens: 0, outputTokens: 0 };
  let report: Prisma.InputJsonValue | null = null;
  let error: string | null = null;

  try {
    const res = await fetch(`${env.AGENT_URL.replace(/\/$/, "")}/investigate`, {
      method: "POST",
      signal: AbortSignal.timeout(280_000),
      headers: {
        Authorization: `Bearer ${env.AGENT_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        run_token: issueRunToken(
          { runId: run.id, projectId: input.projectId },
          env.AGENT_SECRET,
        ),
        provider: run.provider,
        model: run.model,
        api_key: input.apiKey,
        base_url: input.baseUrl,
        max_cost_usd: input.budgetUsd,
        input_price: input.prices.inputPrice,
        output_price: input.prices.outputPrice,
        incident: input.incident,
      }),
    });
    if (!res.ok || !res.body) {
      throw new Error(`The agent service answered ${res.status}.`);
    }
    for await (const line of readNdjson(res.body)) {
      const event = agentEventSchema.parse(line);
      if (event.type === "step") {
        await prisma.agentStep.create({
          data: {
            runId: run.id,
            seq: seq++,
            kind: event.kind,
            title: event.title,
            data: (event.data ?? undefined) as
              Prisma.InputJsonValue | undefined,
            durationMs: event.durationMs ?? null,
          },
        });
      } else if (event.type === "usage") {
        // Running totals. Saved as we go, so a crash still counts the spend.
        usage = event;
        await prisma.agentRun.update({
          where: { id: run.id },
          data: {
            inputTokens: usage.inputTokens,
            outputTokens: usage.outputTokens,
            costUsd: costOf(
              input.prices,
              usage.inputTokens,
              usage.outputTokens,
            ),
          },
        });
      } else if (event.type === "report") report = event.report;
      else error = event.message;
    }
    if (!report && !error) error = "The agent finished without a report.";
  } catch (e) {
    console.error("[agent] run failed", run.id, (e as Error).name);
    error =
      e instanceof Error && e.name === "TimeoutError"
        ? "The investigation took too long and was stopped."
        : e instanceof Error && e.message.startsWith("The agent service")
          ? e.message
          : "Could not reach the agent service.";
  }

  await prisma.agentRun
    .update({
      where: { id: run.id },
      data: {
        status: report ? "done" : "failed",
        report: report ?? undefined,
        error: report ? null : error?.slice(0, 500),
        finishedAt: new Date(),
      },
    })
    // The project or account may have been deleted while we were working
    .catch(() => undefined);
  if (report) await sendIncidentEmail(run.incidentId, "investigated");
}

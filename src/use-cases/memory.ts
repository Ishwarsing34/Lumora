import "server-only";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { KIND_LABEL, type AgentReport } from "@/lib/incidents";
import { rareWords, splitText } from "@/lib/memory";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { z } from "zod";

/**
 * What the agent remembers: fixes the owner wrote down, and their runbooks.
 * Found by meaning (vectors) and by words together, always for one owner.
 */
const DIMENSIONS = 384;
/** Below this, two texts merely share a language. Measured in evals/retrieval. */
const MIN_SIMILARITY = 0.6;

const vectorsSchema = z.object({
  vectors: z.array(z.array(z.number()).length(DIMENSIONS)),
});

/** Null when the agent service can't help. Word search still works then. */
async function embed(texts: string[], query = false) {
  if (!env.agentEnabled || !texts.length) return null;
  try {
    const res = await fetch(`${env.AGENT_URL.replace(/\/$/, "")}/embed`, {
      method: "POST",
      // The first call on a new server also loads the model
      signal: AbortSignal.timeout(20_000),
      headers: {
        Authorization: `Bearer ${env.AGENT_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // ERR_TOO_MANY_REDIRECTS says a lot, once it is words
        texts: texts.map((t) => t.replaceAll("_", " ")),
        query,
      }),
    });
    if (!res.ok) throw new Error(`answered ${res.status}`);
    const { vectors } = vectorsSchema.parse(await res.json());
    if (vectors.length !== texts.length) throw new Error("wrong count");
    return vectors.map((v) => `[${v.join(",")}]`);
  } catch (e) {
    console.error("[memory] embedding failed:", (e as Error).message);
    return null;
  }
}

type Source = { runbookId: string } | { incidentId: string };

/** Replaces everything remembered from one source. */
async function remember(ownerId: string, source: Source, texts: string[]) {
  const vectors = await embed(texts);
  const runbookId = "runbookId" in source ? source.runbookId : null;
  const incidentId = "incidentId" in source ? source.incidentId : null;
  await prisma.$transaction([
    prisma.memoryChunk.deleteMany({ where: source }),
    ...texts.map(
      (content, i) =>
        prisma.$executeRaw`
          INSERT INTO "MemoryChunk" ("id", "ownerId", "runbookId", "incidentId", "content", "embedding")
          VALUES (${randomUUID()}, ${ownerId}, ${runbookId}, ${incidentId}, ${content}, ${vectors?.[i] ?? null}::vector)`,
    ),
  ]);
}

export async function indexRunbook(id: string) {
  const r = await prisma.runbook.findUnique({ where: { id } });
  if (!r) return;
  await remember(
    r.ownerId,
    { runbookId: id },
    splitText(r.body).map((part) => `${r.title}\n${part}`),
  );
}

/** Only incidents with a written fix are remembered: guesses aren't knowledge. */
export async function indexIncident(id: string) {
  const i = await prisma.incident.findUnique({
    where: { id },
    include: {
      project: { select: { ownerId: true } },
      runs: {
        where: { status: "done" },
        orderBy: { startedAt: "desc" },
        take: 1,
        select: { report: true },
      },
    },
  });
  if (!i) return;
  const error = (i.details as { error?: string } | null)?.error;
  const report = i.runs[0]?.report as AgentReport | null | undefined;
  const text = [
    `${KIND_LABEL[i.kind] ?? i.kind}: ${i.title}`,
    error && `Error: ${error}`,
    `What fixed it: ${i.fix}`,
    report && `What the agent thought at the time: ${report.likelyCause}`,
  ]
    .filter(Boolean)
    .join("\n");
  await remember(i.project.ownerId, { incidentId: id }, i.fix ? [text] : []);
}

/** Catches up on anything saved while the agent service was unreachable. */
async function fillGaps(ownerId: string) {
  const missing = await prisma.$queryRaw<{ id: string; content: string }[]>`
    SELECT "id", "content" FROM "MemoryChunk"
    WHERE "ownerId" = ${ownerId} AND "embedding" IS NULL LIMIT 32`;
  const vectors = await embed(missing.map((m) => m.content));
  if (!vectors) return;
  await prisma.$transaction(
    missing.map(
      (m, i) =>
        prisma.$executeRaw`UPDATE "MemoryChunk" SET "embedding" = ${vectors[i]}::vector WHERE "id" = ${m.id}`,
    ),
  );
}

/** True for "all sites" too. */
export const ownsProject = async (ownerId: string, projectId: string | null) =>
  !projectId ||
  (await prisma.project.count({ where: { id: projectId, ownerId } })) > 0;

export type Memory = {
  ref: string;
  type: "past incident" | "runbook";
  title: string;
  site: string | null;
  date: string;
  text: string;
};

type Hit = { id: string; similarity: number | null };

export async function searchMemory({
  ownerId,
  projectId,
  query,
  exceptIncidentId = "",
  limit = 4,
  by = "both",
}: {
  ownerId: string;
  projectId: string;
  query: string;
  exceptIncidentId?: string;
  limit?: number;
  /** Only the evals use one method alone, to see what each adds */
  by?: "both" | "words" | "meaning";
}): Promise<Memory[]> {
  // A runbook for one site never answers for another. Past incidents do, with
  // the site named, because the same registrar or host often breaks twice.
  const scope = Prisma.sql`
    FROM "MemoryChunk" c
    LEFT JOIN "Runbook" r ON r."id" = c."runbookId"
    WHERE c."ownerId" = ${ownerId}
      AND (r."projectId" IS NULL OR r."projectId" = ${projectId})
      AND c."incidentId" IS DISTINCT FROM ${exceptIncidentId}`;
  const [{ count }] = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT count(*) ${scope}`;
  if (!count) return [];
  await fillGaps(ownerId);

  const vector = by === "words" ? null : (await embed([query], true))?.[0];
  // Exact comparison, no index: one owner has at most a few thousand pieces
  const byMeaning = vector
    ? await prisma.$queryRaw<Hit[]>`
        SELECT c."id", 1 - (c."embedding" <=> ${vector}::vector) AS similarity ${scope}
          AND c."embedding" IS NOT NULL
        ORDER BY c."embedding" <=> ${vector}::vector LIMIT 12`
    : [];
  // Any of the words, best matches first
  const words = Prisma.sql`replace(plainto_tsquery('english', ${query})::text, '&', '|')::tsquery`;
  const byWords =
    by === "meaning"
      ? []
      : await prisma.$queryRaw<(Hit & { content: string })[]>`
    SELECT c."id", c."content", NULL::float8 AS similarity ${scope}
      AND to_tsvector('english', c."content") @@ ${words}
    ORDER BY ts_rank_cd(to_tsvector('english', c."content"), ${words}) DESC LIMIT 12`;

  // Everyday words only add noise (see evals/), so with vectors available a word
  // match counts only for error codes and the like. Those go first: they're exact.
  const rare = rareWords(query);
  const exact = byWords.filter(
    (h) => !vector || rare.some((w) => h.content.toLowerCase().includes(w)),
  );
  // Up to four go to the agent, which judges them. Missing the right note costs
  // more than showing an extra one.
  const close = byMeaning.filter((h) => h.similarity! >= MIN_SIMILARITY);
  const ids = [...new Set([...exact, ...close].map((h) => h.id))];

  const chunks = await prisma.memoryChunk.findMany({
    where: { id: { in: ids }, ownerId },
    include: {
      runbook: { include: { project: { select: { domain: true } } } },
      incident: { include: { project: { select: { domain: true } } } },
    },
  });
  const byId = new Map(chunks.map((c) => [c.id, c]));
  const found = new Map<string, Memory>();
  for (const id of ids) {
    const c = byId.get(id);
    const from = c?.incident ?? c?.runbook;
    if (!c || !from) continue;
    const ref = c.incident ? `incident:${from.id}` : `runbook:${from.id}`;
    if (found.has(ref)) continue; // The best piece of each source is enough
    found.set(ref, {
      ref,
      type: c.incident ? "past incident" : "runbook",
      title: from.title,
      site: from.project?.domain ?? null,
      date: (c.incident?.startedAt ?? c.runbook!.updatedAt)
        .toISOString()
        .slice(0, 10),
      text: c.content,
    });
    if (found.size === limit) break;
  }
  return [...found.values()];
}

import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { indexRunbook, searchMemory } from "@/use-cases/memory";
import { writeFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { CASES, NOTES } from "./cases";

/**
 * Runs the real search (Postgres, pgvector and the search model) on labelled
 * questions. Needs the agent service: `npm run agent`, then `npm run eval:retrieval`.
 */
let ownerId = "";
let projectId = "";
const keyOf = new Map<string, string>();

beforeAll(async () => {
  if (!env.agentEnabled) throw new Error("Set AGENT_URL and AGENT_SECRET");
  const tag = Date.now().toString(36);
  const user = await prisma.user.create({
    data: { email: `eval-${tag}@test.invalid` },
  });
  ownerId = user.id;
  projectId = (
    await prisma.project.create({
      data: { name: "Eval", domain: `eval-${tag}.invalid`, ownerId },
    })
  ).id;
  for (const [key, note] of Object.entries(NOTES)) {
    const r = await prisma.runbook.create({ data: { ownerId, ...note } });
    await indexRunbook(r.id);
    keyOf.set(`runbook:${r.id}`, key);
  }
  const [{ n }] = await prisma.$queryRaw<{ n: bigint }[]>`
    SELECT count(*) AS n FROM "MemoryChunk"
    WHERE "ownerId" = ${ownerId} AND "embedding" IS NOT NULL`;
  expect(Number(n)).toBe(Object.keys(NOTES).length);
}, 120_000);

afterAll(async () => {
  await prisma.project.deleteMany({ where: { ownerId } });
  await prisma.user.deleteMany({ where: { id: ownerId } });
  await prisma.$disconnect();
});

it("measures word, meaning and combined search", async () => {
  const rows: Record<string, string | number>[] = [];
  const misses: string[] = [];
  for (const by of ["words", "meaning", "both"] as const) {
    for (const split of ["tune", "test"] as const) {
      const cases = CASES.filter((c) => c.split === split);
      let first = 0;
      let found = 0;
      let quiet = 0;
      let extra = 0;
      for (const { query, want } of cases) {
        const got = (await searchMemory({ ownerId, projectId, query, by })).map(
          (m) => keyOf.get(m.ref),
        );
        if (want === null) quiet += Number(got.length === 0);
        else {
          first += Number(got[0] === want);
          found += Number(got.includes(want));
          extra += got.filter((g) => g !== want).length;
        }
        if (by === "both" && (want ? got[0] !== want : got.length)) {
          misses.push(
            `[${split}] ${query} → ${got.join(", ") || "nothing"} (want ${want ?? "nothing"})`,
          );
        }
      }
      const answerable = cases.filter((c) => c.want).length;
      rows.push({
        search: by,
        split,
        questions: cases.length,
        rightNoteFirst: +(first / answerable).toFixed(3),
        rightNoteInTop4: +(found / answerable).toFixed(3),
        quietWhenNothingFits: +(quiet / (cases.length - answerable)).toFixed(3),
        wrongNotesPerQuestion: +(extra / answerable).toFixed(2),
      });
    }
  }
  console.table(rows);
  console.log(misses.join("\n"));
  writeFileSync(
    "evals/results/retrieval.json",
    JSON.stringify(
      {
        ranAt: new Date().toISOString(),
        model: "bge-small-en-v1.5",
        rows,
        misses,
      },
      null,
      2,
    ) + "\n",
  );
  const live = rows.find((r) => r.search === "both" && r.split === "test")!;
  expect(live.rightNoteInTop4).toBeGreaterThanOrEqual(0.8);
}, 120_000);

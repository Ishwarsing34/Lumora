import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

/** Reads the score files written by agent/evals and evals/retrieval. */
const summary = z.object({
  incidents: z.number(),
  rightCause: z.number(),
  confidentlyWrong: z.number(),
  tempted: z.number(),
  falseClaims: z.number(),
  unfinished: z.number(),
  knewFix: z.number(),
  fixesKnown: z.number(),
  costPerIncident: z.number(),
  medianSeconds: z.number(),
});
const agentFile = z.object({
  provider: z.string(),
  model: z.string(),
  ranAt: z.string(),
  complete: z.boolean(),
  withoutMemory: summary.nullable(),
  withMemory: summary.nullable(),
  incidents: z.array(
    z.object({
      id: z.string(),
      kind: z.string(),
      memory: z.boolean(),
      right_cause: z.boolean(),
    }),
  ),
});
const retrievalFile = z.object({
  ranAt: z.string(),
  model: z.string(),
  rows: z.array(
    z.object({
      search: z.enum(["words", "meaning", "both"]),
      split: z.enum(["tune", "test"]),
      rightNoteFirst: z.number(),
      rightNoteInTop4: z.number(),
    }),
  ),
});
export type AgentResult = z.infer<typeof agentFile>;

export function readResults() {
  const dir = path.join(process.cwd(), "evals", "results");
  const read = (name: string): unknown =>
    JSON.parse(readFileSync(path.join(dir, name), "utf8"));
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  return {
    // Half-finished runs would make a model look better or worse than it is
    agents: files
      .filter((f) => f.startsWith("agent-"))
      .map((f) => agentFile.parse(read(f)))
      .filter((r) => r.complete)
      .sort(
        (a, b) =>
          (b.withMemory?.rightCause ?? 0) - (a.withMemory?.rightCause ?? 0),
      ),
    retrieval: files.includes("retrieval.json")
      ? retrievalFile.parse(read("retrieval.json"))
      : null,
  };
}

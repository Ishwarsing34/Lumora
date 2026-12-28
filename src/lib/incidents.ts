import { z } from "zod";

/** What the agent must hand back. Mirrored in agent/lumora_agent/report.py. */
export const agentReportSchema = z.object({
  summary: z.string().min(1).max(1200),
  likelyCause: z.string().min(1).max(1200),
  /** Used to score the agent. Older reports don't have it. */
  causeType: z.string().max(32).optional(),
  confidence: z.enum(["low", "medium", "high"]),
  evidence: z
    .array(z.object({ claim: z.string().max(600), source: z.string().max(64) }))
    .max(12),
  suggestedActions: z.array(z.string().max(400)).max(6),
  /** Past incidents and runbooks it relied on, like "incident:abc" */
  usedMemory: z.array(z.string().max(80)).max(4).default([]),
});
export type AgentReport = z.infer<typeof agentReportSchema>;

export const agentEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("step"),
    kind: z.enum(["thought", "tool", "check"]),
    title: z.string().max(200),
    data: z.record(z.unknown()).nullish(),
    durationMs: z.number().int().nonnegative().nullish(),
  }),
  z.object({
    type: z.literal("usage"),
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
  }),
  z.object({ type: z.literal("report"), report: agentReportSchema }),
  z.object({ type: z.literal("error"), message: z.string().max(500) }),
]);
export type AgentEvent = z.infer<typeof agentEventSchema>;

export const KIND_LABEL: Record<string, string> = {
  site_down: "Website down",
  traffic_spike: "High traffic",
  traffic_drop: "Traffic stopped",
};

/** Splits a byte stream of newline-delimited JSON into parsed lines. */
export async function* readNdjson(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = done ? "" : lines.pop()!;
    for (const line of lines) if (line.trim()) yield JSON.parse(line);
    if (done) return;
  }
}

/** What the settings page says about the agent. */
export type AgentStatus = {
  watching: number;
  openIncidents: number;
  lastRun: { incidentId: string; status: string; startedAt: string } | null;
};

import { readNdjson } from "@/lib/incidents";
import {
  isHealthyStatus,
  judgeTraffic,
  judgeUptime,
} from "@/lib/monitor/rules";
import {
  bearerMatches,
  issueRunToken,
  open,
  readRunToken,
  seal,
} from "@/lib/secret-box";
import { buildAlertEmail } from "@/use-cases/alerts";
import { describe, expect, it } from "vitest";

const SECRET = "unit-test-secret-0123456789";

describe("stored API keys", () => {
  it("round-trips, and never looks the same twice", () => {
    const a = seal("sk-ant-123", "user-1", SECRET);
    expect(a).not.toContain("sk-ant");
    expect(a).not.toBe(seal("sk-ant-123", "user-1", SECRET));
    expect(open(a, "user-1", SECRET)).toBe("sk-ant-123");
  });

  it("can't be opened for another user, with another secret, or if changed", () => {
    const a = seal("sk-ant-123", "user-1", SECRET);
    expect(() => open(a, "user-2", SECRET)).toThrow();
    expect(() => open(a, "user-1", `${SECRET}x`)).toThrow();
    const [v, iv, tag, body] = a.split(".");
    const flipped = (body[0] === "A" ? "B" : "A") + body.slice(1);
    expect(() =>
      open([v, iv, tag, flipped].join("."), "user-1", SECRET),
    ).toThrow();
  });
});

describe("run tokens", () => {
  const claims = { runId: "r1", projectId: "p1" };

  it("accepts its own token only", () => {
    const t = issueRunToken(claims, SECRET);
    expect(readRunToken(`Bearer ${t}`, SECRET)).toMatchObject(claims);
    expect(readRunToken(`Bearer ${t}`, `${SECRET}x`)).toBeNull();
    const forged = Buffer.from(
      JSON.stringify({ ...claims, projectId: "p2", exp: Date.now() + 1e6 }),
    ).toString("base64url");
    expect(
      readRunToken(`Bearer ${forged}.${t.split(".")[1]}`, SECRET),
    ).toBeNull();
  });

  it("expires", () => {
    const t = issueRunToken(claims, SECRET, -1);
    expect(readRunToken(`Bearer ${t}`, SECRET)).toBeNull();
  });

  it("rejects everything when no secret is configured", () => {
    expect(bearerMatches("Bearer ", "")).toBe(false);
    expect(readRunToken(`Bearer ${issueRunToken(claims, "")}`, "")).toBeNull();
  });
});

describe("detection rules", () => {
  it("needs two failures to call a site down, and one success to clear it", () => {
    expect(judgeUptime([{ ok: false }])).toBe("none");
    expect(judgeUptime([{ ok: false }, { ok: true }])).toBe("none");
    expect(judgeUptime([{ ok: false }, { ok: false }])).toBe("open");
    expect(judgeUptime([{ ok: true }, { ok: false }])).toBe("resolve");
  });

  it("doesn't mistake a bot block for an outage", () => {
    expect([200, 301, 403, 429].every(isHealthyStatus)).toBe(true);
    expect([404, 500, 503].some(isHealthyStatus)).toBe(false);
  });

  it("compares traffic with the same hour in earlier weeks", () => {
    expect(judgeTraffic(400, [100, 100, 90, 110]).spike).toBe("open");
    expect(judgeTraffic(250, [100, 100, 90, 110]).spike).toBe("none");
    expect(judgeTraffic(120, [100, 100, 90, 110]).spike).toBe("resolve");
    expect(judgeTraffic(0, [100, 100, 90, 110]).drop).toBe("open");
    expect(judgeTraffic(12, [2, 2, 1, 1]).spike).not.toBe("open");
    expect(judgeTraffic(0, [3, 2, 4, 1]).drop).not.toBe("open");
    expect(judgeTraffic(5000, [0, 0, 0, 100]).spike).toBe("none");
  });
});

describe("agent stream", () => {
  it("joins lines that arrive in pieces, even inside a character", async () => {
    const bytes = new TextEncoder().encode('{"a":"é"}\n{"b":2}\n{"c":3}');
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const b of bytes) c.enqueue(new Uint8Array([b]));
        c.close();
      },
    });
    const seen = [];
    for await (const line of readNdjson(body)) seen.push(line);
    expect(seen).toEqual([{ a: "é" }, { b: 2 }, { c: 3 }]);
  });
});

describe("alert emails", () => {
  it("escapes names and AI text", () => {
    const { html, subject } = buildAlertEmail({
      kind: "investigated",
      title: "<b>Shop</b>\r\nBcc: x@y.z is down",
      projectName: "Shop",
      domain: "shop.test",
      url: "https://lumora.test/incidents/1",
      report: {
        summary: "<img src=x onerror=alert(1)>",
        likelyCause: "DNS",
        confidence: "low",
        evidence: [],
        suggestedActions: [],
        usedMemory: [],
      },
    });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>Shop");
    expect(subject).not.toMatch(/[\r\n]/);
  });
});

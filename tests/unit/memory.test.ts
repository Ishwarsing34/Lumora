import { rareWords, splitText } from "@/lib/memory";
import { describe, expect, it } from "vitest";

describe("splitText", () => {
  it("keeps short text whole and drops empty paragraphs", () => {
    expect(splitText("One.\n\n\n\nTwo.")).toEqual(["One.\n\nTwo."]);
    expect(splitText("  \n\n ")).toEqual([]);
  });

  it("never loses text or exceeds the limit", () => {
    const long = Array.from({ length: 60 }, (_, i) => `Step ${i} is here.`);
    const text = `${long.join(" ")}\n\n${"x".repeat(250)}`;
    const parts = splitText(text, 100);
    expect(Math.max(...parts.map((p) => p.length))).toBeLessThanOrEqual(100);
    expect(parts.join("").replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
  });
});

it("rareWords keeps codes and hosts, not everyday words", () => {
  expect(
    rareWords("Site down with ENOTFOUND, error 502 from cdn.shop.com. E1234!"),
  ).toEqual(["enotfound", "cdn.shop.com", "e1234"]);
  expect(rareWords("The checkout page is slow today.")).toEqual([]);
});

import { describe, expect, it } from "vitest";
import {
  hostnameMatchesDomain,
  normalizeDomain,
  projectInputSchema,
  trackPayloadSchema,
} from "@/lib/validations";
import { isPrivateIp } from "@/lib/safe-fetch";
import { isBot, parseUserAgent } from "@/lib/user-agent";
import { getCountryFromHeaders } from "@/lib/geo/request";

describe("normalizeDomain", () => {
  it.each([
    ["https://www.Example.com/path?q=1", "example.com"],
    ["example.com/", "example.com"],
    ["  blog.example.co.uk  ", "blog.example.co.uk"],
    ["http://localhost:3000/foo", "localhost:3000"],
    ["example.com.", "example.com"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected);
  });
});

describe("projectInputSchema", () => {
  it("accepts and normalises a valid project", () => {
    const r = projectInputSchema.parse({
      name: " My site ",
      domain: "https://www.MySite.io/",
      description: "hello",
    });
    expect(r).toEqual({
      name: "My site",
      domain: "mysite.io",
      description: "hello",
    });
  });

  it.each(["not a domain", "javascript:alert(1)", "-bad.com", "a..b.com", ""])(
    "rejects %j",
    (domain) => {
      expect(
        projectInputSchema.safeParse({ name: "x", domain, description: "y" })
          .success,
      ).toBe(false);
    },
  );
});

describe("hostnameMatchesDomain (tracking origin check)", () => {
  it("matches exact, www and subdomains", () => {
    expect(hostnameMatchesDomain("https://example.com/a", "example.com")).toBe(
      true,
    );
    expect(
      hostnameMatchesDomain("https://www.example.com/", "example.com"),
    ).toBe(true);
    expect(
      hostnameMatchesDomain("https://blog.example.com/", "example.com"),
    ).toBe(true);
    expect(
      hostnameMatchesDomain("http://localhost:3000/x", "localhost:3000"),
    ).toBe(true);
  });

  it("rejects spoofing attempts that fooled the old url.includes() check", () => {
    expect(
      hostnameMatchesDomain("https://evil.com/?x=example.com", "example.com"),
    ).toBe(false);
    expect(
      hostnameMatchesDomain("https://example.com.evil.com/", "example.com"),
    ).toBe(false);
    expect(
      hostnameMatchesDomain("https://notexample.com/", "example.com"),
    ).toBe(false);
    expect(
      hostnameMatchesDomain("http://localhost:4000/", "localhost:3000"),
    ).toBe(false);
    expect(hostnameMatchesDomain("garbage", "example.com")).toBe(false);
  });
});

describe("trackPayloadSchema", () => {
  const base = {
    event: "pageview",
    domain: "example.com",
    url: "https://example.com/",
  };
  it("accepts a minimal payload", () => {
    expect(trackPayloadSchema.safeParse(base).success).toBe(true);
  });
  it("rejects oversized / malformed fields", () => {
    expect(trackPayloadSchema.safeParse({ ...base, url: "nope" }).success).toBe(
      false,
    );
    expect(
      trackPayloadSchema.safeParse({ ...base, event: "x".repeat(65) }).success,
    ).toBe(false);
    expect(
      trackPayloadSchema.safeParse({ ...base, path: "/".repeat(2000) }).success,
    ).toBe(false);
  });
});

describe("isPrivateIp (SSRF guard)", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
  ])("blocks %s", (ip) => expect(isPrivateIp(ip)).toBe(true));
  it.each(["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"])(
    "allows %s",
    (ip) => expect(isPrivateIp(ip)).toBe(false),
  );
});

describe("user agent parsing", () => {
  it("detects bots and missing UAs", () => {
    expect(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(
      isBot(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36",
      ),
    ).toBe(false);
  });
  it("classifies devices", () => {
    const iphone =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
    expect(parseUserAgent(iphone)).toMatchObject({
      device: "MOBILE",
      os: "iOS",
      browser: "Mobile Safari",
    });
  });
});

describe("country headers", () => {
  it("reads vercel header and falls back to XX", () => {
    expect(
      getCountryFromHeaders(new Headers({ "x-vercel-ip-country": "in" })),
    ).toEqual({ code: "IN", name: "India" });
    expect(getCountryFromHeaders(new Headers())).toEqual({
      code: "XX",
      name: "Unknown",
    });
    expect(
      getCountryFromHeaders(new Headers({ "cf-ipcountry": "<script>" })).code,
    ).toBe("XX");
  });
});

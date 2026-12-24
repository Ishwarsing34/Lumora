import { canonicalRedirect, signInErrorMessage } from "@/lib/auth-flow";
import { describe, expect, it } from "vitest";

const base = {
  path: "/signin?callbackUrl=%2Fprojects",
  authUrl: "https://app.example.com",
  isProduction: true,
};

describe("canonicalRedirect", () => {
  it("sends deployment aliases to the canonical host, keeping the path", () => {
    expect(
      canonicalRedirect({ ...base, host: "app-git-main.example.com" }),
    ).toBe("https://app.example.com/signin?callbackUrl=%2Fprojects");
  });
  it("never loops on the canonical host", () => {
    expect(canonicalRedirect({ ...base, host: "app.example.com" })).toBeNull();
    expect(canonicalRedirect({ ...base, host: "APP.example.com" })).toBeNull();
  });
  it("stays on the canonical origin for protocol-relative paths", () => {
    const url = canonicalRedirect({
      ...base,
      host: "x.test",
      path: "//evil.com",
    });
    expect(new URL(url!).host).toBe("app.example.com");
  });
  it("does nothing outside production or without a valid AUTH_URL", () => {
    const host = "other.example.com";
    expect(
      canonicalRedirect({ ...base, host, isProduction: false }),
    ).toBeNull();
    expect(canonicalRedirect({ ...base, host, authUrl: undefined })).toBeNull();
    expect(canonicalRedirect({ ...base, host, authUrl: "nope" })).toBeNull();
  });
});

describe("signInErrorMessage", () => {
  it("maps codes to plain language and never echoes the code", () => {
    expect(signInErrorMessage(undefined)).toBeNull();
    expect(signInErrorMessage("AccessDenied")).toMatch(/cancelled/);
    expect(signInErrorMessage("Configuration")).toMatch(/try again/);
    expect(signInErrorMessage("<script>")).not.toContain("<");
  });
});

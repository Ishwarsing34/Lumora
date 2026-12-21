import { expect, test, uid } from "./fixtures";

test.describe("settings", () => {
  test.afterAll(async ({ prisma }) => {
    await prisma.apiKey.deleteMany({ where: { name: { startsWith: "e2e-" } } });
  });

  test("shows profile and switches theme", async ({ authedPage: page }) => {
    await page.goto("/settings");
    await expect(page.getByText("Demo User").first()).toBeVisible();
    await expect(page.getByText("demo@lumora.local").first()).toBeVisible();

    const light = page.getByRole("button", { name: "Light", exact: true });
    await light.click();
    await expect(light).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveClass(/light/);

    const dark = page.getByRole("button", { name: "Dark", exact: true });
    await dark.click();
    await expect(dark).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("API key lifecycle", async ({ authedPage: page }) => {
    const name = `e2e-${uid()}`;
    await page.goto("/settings");
    await page.getByPlaceholder("Key name, e.g. Grafana").fill(name);
    await page.getByRole("button", { name: "Create key" }).click();

    const keyEl = page.locator("code", { hasText: /^lm_/ }).first();
    await expect(keyEl).toBeVisible();
    const key = (await keyEl.textContent())!.trim();
    expect(key).toMatch(/^lm_/);

    const url =
      "/api/v1/stats?domain=docs.aurora-demo.dev&range=7d&breakdown=page";
    const ok = await page.request.get(url, {
      headers: { Authorization: `Bearer ${key}` },
    });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toHaveProperty("summary");

    const bad = await page.request.get(url, {
      headers: { Authorization: "Bearer lm_invalid" },
    });
    expect(bad.status()).toBe(401);

    await page.getByRole("button", { name: `Revoke ${name}` }).click();
    await expect(
      page.getByRole("button", { name: `Revoke ${name}` }),
    ).toHaveCount(0);
    const revoked = await page.request.get(url, {
      headers: { Authorization: `Bearer ${key}` },
    });
    expect(revoked.status()).toBe(401);
  });
});

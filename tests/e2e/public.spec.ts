import { expect, test } from "./fixtures";

test.describe("public pages", () => {
  test("landing page renders hero, brand and nav", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1#hero-heading")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Lumora" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign in" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Get started" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "See a live demo" }),
    ).toBeVisible();
  });

  test("tapping a question on the landing page shows its answer", async ({
    page,
  }) => {
    await page.goto("/");
    const answer = page.locator("#question-answer");
    await page.getByRole("button", { name: "How did they find me?" }).click();
    await expect(answer.getByText("Instagram", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Do visitors become customers?" })
      .click();
    await expect(answer.getByText(/4 out of every 50/)).toBeVisible();
  });

  test("Live demo redirects to the read-only shared dashboard", async ({
    page,
    shareToken,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "See a live demo" }).click();
    await page.waitForURL(`**/share/${shareToken}**`, { timeout: 40_000 });
    await expect(
      page.getByRole("heading", { name: "Aurora Docs" }).first(),
    ).toBeVisible({ timeout: 40_000 });
    await expect(page.getByRole("tab", { name: "Overview" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Site health" })).toHaveCount(0);
    await expect(
      page.getByRole("tab", { name: "Setup & sharing" }),
    ).toHaveCount(0);
  });

  test("/demo redirects to /share/<token>", async ({ page, shareToken }) => {
    await page.goto("/demo");
    await expect(page).toHaveURL(new RegExp(`/share/${shareToken}`), {
      timeout: 40_000,
    });
  });

  test("sign-in page renders", async ({ page }) => {
    await page.goto("/signin");
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  });

  test("a broken Google callback lands on a sign-in page you can retry", async ({
    page,
  }) => {
    await page.goto("/api/auth/callback/google?code=stale");
    await expect(page).toHaveURL(/\/signin\?error=/);
    await expect(page.getByText("Please try again")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  });

  test("unauthenticated /projects redirects to sign-in", async ({ page }) => {
    await page.goto("/projects");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fprojects/);
  });

  test("unknown share token shows the 404 page", async ({ page }) => {
    const res = await page.goto("/share/does-not-exist-token");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("This page wandered off")).toBeVisible();
  });

  test("robots, sitemap and health endpoints", async ({ request }) => {
    expect((await request.get("/robots.txt")).status()).toBe(200);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    expect(await health.json()).toMatchObject({ status: "ok" });
  });

  test("agent results are public and say what was measured", async ({
    page,
  }) => {
    await page.goto("/results");
    await expect(
      page.getByRole("heading", { name: "How good is the agent?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("row", { name: /Script, no AI 60% 60%/ }),
    ).toBeVisible();
  });
});

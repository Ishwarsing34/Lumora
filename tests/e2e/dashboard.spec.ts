import { expect, test } from "./fixtures";

test.describe("dashboard", () => {
  test("lists the seeded projects and opens one", async ({
    authedPage: page,
  }) => {
    test.slow(); // dashboard SSR can take several seconds
    await page.goto("/projects");
    for (const name of ["Aurora Docs", "Pixel Bakery", "Personal Portfolio"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await page
      .getByRole("link", { name: "Open Aurora Docs analytics" })
      .click();
    await expect(page).toHaveURL(/\/projects\/docs\.aurora-demo\.dev/, {
      timeout: 75_000,
    });
    await expect(page.getByText("Unique visitors").first()).toBeVisible({
      timeout: 75_000,
    });
  });

  test("KPIs, top pages and range picker", async ({ authedPage: page }) => {
    test.slow(); // dashboard SSR can take several seconds
    await page.goto("/projects/docs.aurora-demo.dev?range=30d");
    await expect(page.getByText("Unique visitors").first()).toBeVisible();
    await expect(page.getByText("Pageviews").first()).toBeVisible();
    await expect(page.getByText("Bounce rate").first()).toBeVisible();
    await expect(page.getByText("/getting-started").first()).toBeVisible();

    await page.getByRole("radio", { name: "7D" }).click();
    await expect(page).toHaveURL(/range=7d/, { timeout: 75_000 });
  });

  test("every tab can be opened", async ({ authedPage: page }) => {
    await page.goto("/projects/docs.aurora-demo.dev?range=30d");
    const tabs: [string, RegExp][] = [
      ["Events & Goals", /Goals & conversions|Custom events/],
      ["Engagement", /Bounce rate|Views per visit/],
      [
        "Performance",
        /Page load performance|Page load time|No performance samples/,
      ],
      ["Site health", /Site health/],
      ["Setup & sharing", /Install tracking|Share dashboard|Export data/],
    ];
    for (const [name, content] of tabs) {
      const tab = page.getByRole("tab", { name });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(
        page.getByRole("tabpanel").getByText(content).first(),
      ).toBeVisible();
    }
  });

  test("unknown project domain is a 404", async ({ authedPage: page }) => {
    const res = await page.goto("/projects/no-such-site.example.com");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("This page wandered off")).toBeVisible();
  });
});

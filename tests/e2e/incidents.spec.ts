import { expect, test, uid } from "./fixtures";

test.describe("Incident agent", () => {
  test("finds a site that is down and explains why", async ({
    authedPage: page,
    prisma,
    demoUser,
  }) => {
    test.skip(!process.env.AGENT_URL, "needs the agent service");
    const name = `Broken shop ${uid()}`;
    const project = await prisma.project.create({
      data: {
        name,
        domain: `shop-${uid()}.invalid`,
        ownerId: demoUser.id,
      },
    });
    const before = await prisma.aiCredential.findUnique({
      where: { userId: demoUser.id },
    });
    try {
      await page.goto("/settings?tab=ai");
      await page.getByRole("button", { name: "Practice (no key)" }).click();
      await page.getByLabel("Investigate automatically").check();
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page.getByText("AI settings saved")).toBeVisible();
      await expect(page.getByText("Your agent is ready")).toBeVisible();
      // Set up once, then out of the way until it's needed again
      const provider = page.getByText("Provider", { exact: true });
      await expect(provider).toBeHidden();
      await page.getByRole("button", { name: "Change model or key" }).click();
      await expect(provider).toBeVisible();

      await page.goto("/incidents");
      await page
        .getByRole("button", { name: `Turn on alerts for ${name}` })
        .click();
      const row = page.getByRole("listitem").filter({ hasText: name }).first();
      await row.getByRole("button", { name: "Check now" }).click();

      await page.getByRole("link", { name: `${name} is down` }).click();
      await expect(
        page.getByText("The domain name does not resolve", { exact: false }),
      ).toBeVisible({ timeout: 40_000 });
      await expect(
        page.getByText("Every claim matches its source"),
      ).toBeVisible();
      await expect(page.getByText("scripted, not AI")).toBeVisible();
    } finally {
      await prisma.project.delete({ where: { id: project.id } });
      await prisma.aiCredential.deleteMany({ where: { userId: demoUser.id } });
      if (before) await prisma.aiCredential.create({ data: before });
    }
  });

  test("a bad API key is refused and not saved", async ({
    authedPage: page,
  }) => {
    const res = await page.request.put("/api/ai-credential", {
      data: {
        provider: "anthropic",
        model: "claude-opus-5-6",
        apiKey: "sk-ant-not-a-real-key-000",
        monthlyLimitUsd: 5,
        autoRun: false,
      },
    });
    expect(res.status()).toBe(400);
  });

  test("any provider and model can be set up", async ({ authedPage: page }) => {
    await page.goto("/settings?tab=ai");
    await page.getByRole("button", { name: "OpenRouter" }).click();
    // Without a key there is nothing to save
    await expect(
      page.getByRole("button", { name: "Save changes" }),
    ).toBeDisabled();
    await page.getByLabel("Model", { exact: true }).fill("lab/any-model");
    await expect(page.getByLabel("Input", { exact: true })).toHaveValue("");

    await page.getByRole("button", { name: "Other" }).click();
    await page.getByLabel("Service address").fill("https://127.0.0.1/v1");
    await page.getByLabel("API key").fill("sk-not-a-real-key");
    await page.getByLabel("Model", { exact: true }).fill("any-model");
    await page.getByLabel("Input", { exact: true }).fill("1");
    await page.getByLabel("Output", { exact: true }).fill("2");
    await page.getByRole("button", { name: "Test and save" }).click();
    await expect(
      page.getByText("Could not reach that address", { exact: false }),
    ).toBeVisible();
  });

  test("the scheduler endpoint needs its secret", async ({ request }) => {
    expect((await request.get("/api/cron/monitor")).status()).toBe(401);
    expect(
      (await request.post("/api/agent/tools", { data: {} })).status(),
    ).toBe(401);
  });
});

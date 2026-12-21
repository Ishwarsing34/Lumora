import { expect, test } from "./fixtures";

test.describe("command palette", () => {
  test("opens with Ctrl+K, navigates and closes with Escape", async ({
    authedPage: page,
  }) => {
    await page.goto("/projects");
    await expect(
      page.getByRole("heading", { name: "Pixel Bakery" }),
    ).toBeVisible();
    const input = page.getByPlaceholder("Search projects, actions…");

    await page.keyboard.press("Control+k");
    await expect(input).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(input).toBeHidden();

    await page.keyboard.press("Control+k");
    await expect(input).toBeVisible();
    await input.fill("Pixel");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/projects\/pixelbakery-demo\.shop/);
  });
});

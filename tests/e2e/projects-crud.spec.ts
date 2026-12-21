import { expect, test, uid } from "./fixtures";

const SLOW = 75_000; // router.refresh() re-renders server components

test.describe("projects CRUD", () => {
  const domain = `e2e-${uid()}.example.com`;
  const name = `E2E ${uid()}`;

  test.afterEach(async ({ prisma }) => {
    await prisma.project.deleteMany({ where: { domain } });
  });

  test("create, edit and delete a project", async ({
    authedPage: page,
    prisma,
  }) => {
    test.slow(); // dashboard SSR can take several seconds
    await page.goto("/projects");
    await page.getByRole("button", { name: /New project/ }).click();
    await page.getByPlaceholder("Project name").fill(name);
    await page.getByPlaceholder("Domain (example.com)").fill(domain);
    await page
      .getByPlaceholder("Write a description, a project brief...")
      .fill("created by e2e");
    await page.getByRole("button", { name: "Create Project" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible({
      timeout: SLOW,
    });
    expect(await prisma.project.count({ where: { domain } })).toBe(1);

    // edit
    const renamed = `${name} v2`;
    await page
      .getByRole("button", { name: `Edit ${name}` })
      .click({ force: true });
    const nameInput = page.getByPlaceholder("Project name");
    await expect(nameInput).toHaveValue(name);
    await nameInput.fill(renamed);
    await page.getByRole("button", { name: "Update Project" }).click();
    await expect
      .poll(() => prisma.project.count({ where: { domain, name: renamed } }))
      .toBe(1);
    await expect(page.getByRole("heading", { name: renamed })).toBeVisible({
      timeout: SLOW,
    });

    // delete
    await page
      .getByRole("button", { name: `Delete ${renamed}` })
      .click({ force: true });
    await expect(
      page.getByText(`Are you sure you want to delete ${renamed}?`),
    ).toBeVisible();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("heading", { name: renamed })).toHaveCount(0, {
      timeout: SLOW,
    });
    await expect
      .poll(() => prisma.project.count({ where: { domain } }))
      .toBe(0);
  });
});

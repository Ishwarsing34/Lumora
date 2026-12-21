import { expect, test } from "./fixtures";

test.describe("data export", () => {
  test("CSV and JSON export for Aurora Docs", async ({
    authedPage: page,
    prisma,
  }) => {
    const project = await prisma.project.findUniqueOrThrow({
      where: { domain: "docs.aurora-demo.dev" },
    });
    const base = `/api/project/${project.id}/export?range=7d`;

    const csv = await page.request.get(base);
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    expect((await csv.text()).split("\n")[0]).toContain(
      "createdAt,type,name,path",
    );

    const json = await page.request.get(`${base}&format=json`);
    expect(json.status()).toBe(200);
    expect(Array.isArray(await json.json())).toBe(true);
  });
});

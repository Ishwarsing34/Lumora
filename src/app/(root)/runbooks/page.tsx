import { auth } from "@/auth";
import prisma from "@/lib/db";
import { redirect } from "next/navigation";
import { Runbooks } from "./_components/runbooks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Runbooks" };

export default async function RunbooksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const ownerId = session.user.id;
  const [runbooks, projects, fixes] = await Promise.all([
    prisma.runbook.findMany({
      where: { ownerId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, body: true, projectId: true },
    }),
    prisma.project.findMany({
      where: { ownerId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.incident.count({
      where: { project: { ownerId }, fix: { not: null } },
    }),
  ]);
  return (
    <div className="flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold md:text-4xl">Runbooks</h1>
        <p className="max-w-prose text-muted-foreground">
          Notes on how to fix your websites. When something breaks, the agent
          looks through these and{" "}
          {fixes === 0
            ? "any fixes you've written on past incidents"
            : fixes === 1
              ? "the fix you wrote on a past incident"
              : `the ${fixes} fixes you wrote on past incidents`}
          .
        </p>
      </div>
      <Runbooks runbooks={runbooks} projects={projects} />
    </div>
  );
}

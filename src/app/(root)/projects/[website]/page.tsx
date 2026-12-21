import { Dashboard } from "@/components/dashboard/dashboard";
import { assertAuthenticated } from "@/lib/session";
import { getOwnedProject } from "@/lib/project-access";
import { loadDashboard } from "@/use-cases/dashboard";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ website: string }>;
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { website } = await params;
  return { title: decodeURIComponent(website) };
}

export default async function ProjectPage({ params, searchParams }: Props) {
  const [{ website }, query] = await Promise.all([params, searchParams]);
  const user = await assertAuthenticated();
  const project = await getOwnedProject(decodeURIComponent(website), user.id);
  if (!project) notFound();

  const data = await loadDashboard(project, query);
  return (
    <div className="p-4 md:p-8">
      <Dashboard data={data} mode="owner" />
    </div>
  );
}

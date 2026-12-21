import { Dashboard } from "@/components/dashboard/dashboard";
import { AuroraBackground } from "@/components/motion";
import { ThemeToggle } from "@/components/globals/theme-toggle";
import { getSharedProject } from "@/lib/project-access";
import { loadDashboard } from "@/use-cases/dashboard";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const project = await getSharedProject(token);
  return {
    title: project ? `${project.name} analytics` : "Shared dashboard",
    robots: { index: false, follow: false },
  };
}

export default async function SharedDashboardPage({
  params,
  searchParams,
}: Props) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const project = await getSharedProject(token);
  if (!project) notFound();
  const data = await loadDashboard(project, query);

  return (
    <div className="relative min-h-screen">
      <AuroraBackground intensity={0.45} className="fixed" />
      <header className="glass sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" width={24} height={24} alt="" />
            <span className="font-semibold">Lumora</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              Public dashboard
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="relative mx-auto max-w-7xl p-4 md:p-8">
        <Dashboard data={data} mode="shared" shareToken={token} />
      </main>
    </div>
  );
}

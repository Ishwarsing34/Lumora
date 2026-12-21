import { CommandPalette } from "@/components/command-palette";
import { ComponentWrapper } from "@/components/globals/component-wrapper";
import { AuroraBackground } from "@/components/motion";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { SidebarProvider } from "@/contexts/sidebar-context";
import { assertAuthenticated } from "@/lib/session";
import prisma from "@/lib/db";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await assertAuthenticated();
  const projects = await prisma.project.findMany({
    where: { ownerId: user.id },
    select: { name: true, domain: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <SidebarProvider>
      <div className="relative flex h-screen overflow-hidden bg-background">
        <AuroraBackground intensity={0.35} />
        <div className="relative z-10 hidden md:block">
          <Sidebar />
        </div>
        <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
          <div className="md:hidden">
            <Navbar />
          </div>
          <main id="main" className="flex-1 overflow-y-auto">
            <ComponentWrapper>{children}</ComponentWrapper>
          </main>
        </div>
      </div>
      <CommandPalette projects={projects} />
    </SidebarProvider>
  );
}

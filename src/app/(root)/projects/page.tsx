import { getProjectSparklines } from "@/data-access/stats";
import { assertAuthenticated } from "@/lib/session";
import { getAllProjects } from "@/use-cases/projects";
import { Suspense } from "react";
import { EmptyProject } from "./_components/empty-project";
import { Header } from "./_components/header";
import { CreateModal } from "./_components/modal/create";
import { DeleteModal } from "./_components/modal/delete";
import { EditModal } from "./_components/modal/edit";
import { ProjectCard } from "./_components/project-card";
import { ProjectSkelteon } from "./_components/project-skeleton";

export const metadata = { title: "Projects" };

const ProjectsPage = async () => (
  <div className="flex h-full w-full flex-col">
    <Header title="Your Projects" />
    <Suspense fallback={<ProjectSkelteon />}>
      <Projects />
    </Suspense>
    <CreateModal />
    <EditModal />
    <DeleteModal />
  </div>
);

const Projects = async () => {
  const user = await assertAuthenticated();
  const projects = (await getAllProjects(user.id)) ?? [];
  if (!projects.length) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyProject />
      </div>
    );
  }
  const sparks = await getProjectSparklines(projects.map((p) => p.id));
  return (
    <div className="grid w-full grid-cols-1 gap-4 p-4 md:grid-cols-2 md:p-8 xl:grid-cols-3">
      {projects.map((p, i) => (
        <ProjectCard key={p.id} data={p} spark={sparks[p.id] ?? []} index={i} />
      ))}
    </div>
  );
};

export default ProjectsPage;

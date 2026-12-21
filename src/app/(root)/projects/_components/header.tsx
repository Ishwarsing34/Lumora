import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { CreateProject } from "./create-project";

export const Header = ({
  project,
  title,
}: {
  project?: string;
  title: string;
}) => (
  <div className="flex items-center justify-between px-4 pt-6 md:px-8">
    <div className="flex items-center gap-2">
      <Link
        href="/projects"
        className="text-2xl font-semibold tracking-tight md:text-3xl"
      >
        {title}
      </Link>
      {project && (
        <>
          <ChevronRight className="size-4 text-muted-foreground" />
          <span className="text-muted-foreground">{project}</span>
        </>
      )}
    </div>
    {!project && <CreateProject />}
  </div>
);

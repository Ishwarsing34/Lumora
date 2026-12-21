"use client";

import { StatusPage } from "@/components/globals/status-page";
import { Button } from "@/components/ui/button";
import { FolderGit2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

/** Error boundary inside the app shell, so the sidebar stays usable. */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      fullScreen={false}
      code="Oops"
      title="This view failed to load"
      description="Your data is safe. This is usually temporary — retry, or pick another project."
      footnote={error.digest ? `Reference: ${error.digest}` : undefined}
      actions={
        <>
          <Button variant="aurora" onClick={reset}>
            <RotateCcw /> Retry
          </Button>
          <Button asChild variant="glass">
            <Link href="/projects">
              <FolderGit2 /> All projects
            </Link>
          </Button>
        </>
      }
    />
  );
}

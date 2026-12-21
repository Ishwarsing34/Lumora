"use client";

import { StatusPage } from "@/components/globals/status-page";
import { Button } from "@/components/ui/button";
import { Home, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function RootError({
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
      code="500"
      title="Something went wrong"
      description="An unexpected error occurred. It has been logged — try again, or head back home."
      footnote={error.digest ? `Reference: ${error.digest}` : undefined}
      actions={
        <>
          <Button variant="aurora" onClick={reset}>
            <RotateCcw /> Try again
          </Button>
          <Button asChild variant="glass">
            <Link href="/">
              <Home /> Home
            </Link>
          </Button>
        </>
      }
    />
  );
}

import { StatusPage } from "@/components/globals/status-page";
import { Button } from "@/components/ui/button";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="This page wandered off"
      description="The page you're looking for doesn't exist, was moved, or the share link was turned off."
      actions={
        <>
          <Button asChild variant="aurora">
            <Link href="/projects">
              <LayoutDashboard /> Go to dashboard
            </Link>
          </Button>
          <Button asChild variant="glass">
            <Link href="/">
              <ArrowLeft /> Back home
            </Link>
          </Button>
        </>
      }
    />
  );
}

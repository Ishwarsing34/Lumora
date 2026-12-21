import { assertAuthenticated } from "@/lib/session";
import { getOwnedProject } from "@/lib/project-access";
import { notFound } from "next/navigation";

/**
 * Ownership check lives in the layout, which renders *before* the page's
 * loading.tsx Suspense boundary starts streaming — so an unknown or foreign
 * project gets a real HTTP 404 instead of a 200 with 404 content.
 */
export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ website: string }>;
}) {
  const { website } = await params;
  const user = await assertAuthenticated();
  const project = await getOwnedProject(decodeURIComponent(website), user.id);
  if (!project) notFound();
  return children;
}

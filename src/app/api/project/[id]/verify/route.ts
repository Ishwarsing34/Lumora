import { fail, json, limitOr429, requireUser } from "@/lib/api";
import prisma from "@/lib/db";
import { getOwnedProject } from "@/lib/project-access";
import { safeFetchText } from "@/lib/safe-fetch";
import * as cheerio from "cheerio";

export const dynamic = "force-dynamic";

/** Checks whether the tracking script is installed and events are arriving. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const project = await getOwnedProject(id, user.id);
  if (!project) return fail("Project not found", 404);
  const limited = await limitOr429("fetch", user.id);
  if (limited) return limited;

  const last = await prisma.event.findFirst({
    where: { projectId: project.id },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  let scriptFound = false;
  let domainMatches = false;
  let reachable = false;
  let error: string | null = null;
  let meta: {
    title: string | null;
    description: string | null;
    ogImage: string | null;
    favicon: boolean;
    viewport: boolean;
    lang: string | null;
    h1Count: number;
  } | null = null;
  try {
    const { text, status } = await safeFetchText(`https://${project.domain}`);
    reachable = status < 400;
    const $ = cheerio.load(text);
    const content = (sel: string) => $(sel).attr("content")?.trim() || null;
    meta = {
      title: $("title").first().text().trim() || null,
      description: content('meta[name="description"]'),
      ogImage: content('meta[property="og:image"]'),
      favicon: $('link[rel~="icon"]').length > 0,
      viewport: $('meta[name="viewport"]').length > 0,
      lang: $("html").attr("lang") ?? null,
      h1Count: $("h1").length,
    };
    $("script[src]").each((_, el) => {
      const src = $(el).attr("src") ?? "";
      if (src.includes("tracking-script.js")) {
        scriptFound = true;
        const d = ($(el).attr("data-domain") ?? "")
          .replace(/^www\./, "")
          .toLowerCase();
        if (d === project.domain) domainMatches = true;
      }
    });
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not reach the site";
  }

  return json({
    success: true,
    reachable,
    scriptFound,
    domainMatches,
    lastEventAt: last?.createdAt ?? null,
    receivingData:
      !!last && Date.now() - last.createdAt.getTime() < 24 * 3600_000,
    error,
    meta,
  });
}

import prisma from "@/lib/db";
import { NextResponse } from "next/server";

/**
 * "Live demo" entry point: sends visitors to the first publicly shared project.
 * Works in production without exposing any login.
 */
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const project = await prisma.project.findFirst({
    where: { isPublic: true, shareToken: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { shareToken: true },
  });
  const target = project?.shareToken
    ? `/share/${project.shareToken}`
    : "/signin";
  return NextResponse.redirect(new URL(target, req.url), 307);
}

import "server-only";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { rateLimit, type LimiterName } from "./rate-limit";

export const json = (
  body: Record<string, unknown>,
  status = 200,
  headers?: HeadersInit,
) => NextResponse.json(body, { status, headers });

export const fail = (message: string, status: number, extra?: object) =>
  json({ success: false, message, ...extra }, status);

export const zodFail = (error: ZodError) =>
  fail(error.issues[0]?.message ?? "Invalid input", 400, {
    issues: error.flatten().fieldErrors,
  });

/** Returns the session user or a ready-made 401 response. */
export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    return { user: null, response: fail("Unauthorized", 401) } as const;
  }
  return { user: session.user, response: null } as const;
}

export async function limitOr429(name: LimiterName, key: string) {
  const res = await rateLimit(name, key);
  if (res.ok) return null;
  return fail("Too many requests, slow down.", 429, {
    retryAfter: res.retryAfter,
  });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

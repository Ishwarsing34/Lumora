import prisma from "@/lib/db";
import { getCountryFromHeaders } from "@/lib/geo/request";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { isBot, parseUserAgent } from "@/lib/user-agent";
import { referrerSource, visitorHash } from "@/lib/visitor";
import {
  hostnameMatchesDomain,
  normalizeDomain,
  trackPayloadSchema,
} from "@/lib/validations";
import { NextRequest, NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

const MAX_BODY_BYTES = 16 * 1024;

const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: corsHeaders });

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  // sendBeacon posts text/plain, XHR posts application/json — read raw text
  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > MAX_BODY_BYTES) {
    return reply({ error: "Invalid payload" }, 400);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply({ error: "Invalid JSON" }, 400);
  }

  const parsed = trackPayloadSchema.safeParse(body);
  if (!parsed.success) return reply({ error: "Invalid payload" }, 400);
  const payload = parsed.data;

  const domain = normalizeDomain(payload.domain);
  if (!hostnameMatchesDomain(payload.url, domain)) {
    return reply({ error: "data-domain does not match the page URL" }, 400);
  }

  const userAgent = payload.user_agent || req.headers.get("user-agent");
  if (isBot(userAgent)) return reply({ success: true, ignored: "bot" });

  const ip = getClientIp(req.headers);
  const limited = await rateLimit("track", `${ip}:${domain}`);
  if (!limited.ok) return reply({ error: "Rate limited" }, 429);

  try {
    const project = await prisma.project.findUnique({
      where: { domain },
      select: { id: true },
    });
    if (!project) return reply({ error: "Unknown project" }, 404);

    const event = payload.event;
    const isPageview = event === "pageview" ? 1 : 0;
    const isSession = event === "session_start" ? 1 : 0;

    const { code: countryCode, name: countryName } = getCountryFromHeaders(
      req.headers,
    );
    const { device, os, browser } = parseUserAgent(userAgent);
    const referrerHost = referrerSource(payload.referrer, domain);
    const sourceName = (payload.utm?.source || referrerHost).slice(0, 253);
    const path = (payload.path || "/").slice(0, 1024);
    const data = (payload.data ?? {}) as Record<string, unknown>;
    const num = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v)
        ? Math.max(0, Math.min(Math.round(v), 2_147_483_647))
        : null;

    await prisma.event.create({
      data: {
        projectId: project.id,
        type: event.slice(0, 32),
        name:
          event === "event"
            ? String(data.action ?? data.category ?? "custom").slice(0, 128)
            : null,
        path,
        title: payload.title?.slice(0, 512) || null,
        referrer: payload.referrer?.slice(0, 1024) || null,
        source: sourceName,
        utmSource: payload.utm?.source || null,
        utmMedium: payload.utm?.medium || null,
        utmCampaign: payload.utm?.campaign || null,
        country: countryCode,
        device,
        os: os.slice(0, 64),
        browser: browser.slice(0, 64),
        language: payload.language || null,
        visitorHash: visitorHash(ip, userAgent ?? "", domain),
        sessionId: (payload.session_id || "unknown").slice(0, 64),
        duration:
          event === "performance"
            ? num(data.load_time)
            : event === "session_end"
              ? num(data.duration)
              : null,
        props: Object.keys(data).length
          ? (JSON.parse(JSON.stringify(data)) as object)
          : undefined,
      },
    });

    // Only pageviews / session starts change the legacy aggregate counters
    if (!isPageview && !isSession) {
      return reply({ success: true, event });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    await prisma.$transaction(async (tx) => {
      const analytics = await tx.analytics.upsert({
        where: { projectId: project.id },
        update: {
          totalPageVisits: { increment: isPageview },
          totalVisitors: { increment: isSession },
        },
        create: {
          projectId: project.id,
          totalPageVisits: isPageview,
          totalVisitors: isSession,
        },
        select: { id: true },
      });
      const analyticsId = analytics.id;

      await Promise.all([
        tx.visitData.upsert({
          where: { analyticsId_date: { analyticsId, date: today } },
          update: {
            pageVisits: { increment: isPageview },
            visitors: { increment: isSession },
          },
          create: {
            analyticsId,
            date: today,
            pageVisits: isPageview,
            visitors: isSession,
          },
        }),
        tx.routeAnalytics.upsert({
          where: { analyticsId_route: { analyticsId, route: path } },
          update: {
            pageVisits: { increment: isPageview },
            visitors: { increment: isSession },
          },
          create: {
            analyticsId,
            route: path,
            pageVisits: isPageview,
            visitors: isSession,
          },
        }),
        ...(isSession
          ? [
              tx.countryAnalytics.upsert({
                where: {
                  analyticsId_countryCode: { analyticsId, countryCode },
                },
                update: { visitors: { increment: 1 } },
                create: { analyticsId, countryCode, countryName, visitors: 1 },
              }),
              tx.deviceAnalytics.upsert({
                where: {
                  analyticsId_deviceType: { analyticsId, deviceType: device },
                },
                update: { visitors: { increment: 1 } },
                create: { analyticsId, deviceType: device, visitors: 1 },
              }),
              tx.oSAnalytics.upsert({
                where: { analyticsId_osName: { analyticsId, osName: os } },
                update: { visitors: { increment: 1 } },
                create: { analyticsId, osName: os, visitors: 1 },
              }),
              tx.sourceAnalytics.upsert({
                where: { analyticsId_sourceName: { analyticsId, sourceName } },
                update: { visitors: { increment: 1 } },
                create: { analyticsId, sourceName, visitors: 1 },
              }),
            ]
          : []),
      ]);
    });

    return reply({ success: true, event });
  } catch (error) {
    console.error("[api/track] ingestion failed", error);
    return reply({ error: "Failed to record event" }, 500);
  }
}

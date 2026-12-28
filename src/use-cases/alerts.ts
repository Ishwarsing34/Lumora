import "server-only";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import type { AgentReport } from "@/lib/incidents";

type Kind = "opened" | "investigated" | "resolved";

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export function buildAlertEmail(opts: {
  kind: Kind;
  title: string;
  projectName: string;
  domain: string;
  url: string;
  report?: AgentReport | null;
}) {
  const { kind, title, projectName, domain, url, report } = opts;
  const subject = {
    opened: `${title}`,
    investigated: `What we found: ${title}`,
    resolved: `Resolved: ${title}`,
  }[kind].replace(/[\r\n]+/g, " ");

  const lines =
    kind === "investigated" && report
      ? [
          report.summary,
          `Likely cause (${report.confidence} confidence): ${report.likelyCause}`,
          ...report.suggestedActions.map((a, i) => `${i + 1}. ${a}`),
        ]
      : kind === "resolved"
        ? [`${projectName} (${domain}) looks normal again.`]
        : [`Lumora noticed a problem on ${projectName} (${domain}).`];

  const text = [...lines, "", `Details: ${url}`].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#17181c">
<h2 style="margin:0 0 16px">${esc(subject)}</h2>
${lines.map((l) => `<p style="margin:0 0 12px;line-height:1.5">${esc(l)}</p>`).join("\n")}
<p style="margin:24px 0"><a href="${esc(url)}" style="background:#ffcb29;color:#17181c;padding:12px 18px;border-radius:8px;font-weight:700;text-decoration:none">Open the incident</a></p>
<p style="font-size:13px;color:#595c64">You get this because alerts are on for ${esc(domain)}. Turn them off on the Incidents page.</p>
</div>`;
  return { subject, text, html };
}

/** Never throws: a mail problem must not stop monitoring. */
export async function sendIncidentEmail(incidentId: string, kind: Kind) {
  const record = (status: string, error?: string) =>
    prisma.alertEmail
      .create({
        data: { incidentId, kind, status, error: error?.slice(0, 300) },
      })
      .catch(() => undefined);

  try {
    const incident = await prisma.incident.findUnique({
      where: { id: incidentId },
      include: {
        project: { include: { owner: true, monitor: true } },
        runs: {
          where: { status: "done" },
          orderBy: { startedAt: "desc" },
          take: 1,
        },
      },
    });
    if (!incident?.project.monitor?.email) return;
    if (!env.RESEND_API_KEY) {
      await record("skipped", "Email is not set up on this server");
      return;
    }
    const base = env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const message = buildAlertEmail({
      kind,
      title: incident.title,
      projectName: incident.project.name,
      domain: incident.project.domain,
      url: `${base}/incidents/${incident.id}`,
      report: incident.runs[0]?.report as AgentReport | undefined,
    });
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `${incidentId}-${kind}-${incident.runs[0]?.id ?? 0}`,
      },
      body: JSON.stringify({
        from: env.ALERT_FROM_EMAIL || "Lumora <onboarding@resend.dev>",
        // Only ever the account owner, so Lumora can't be used to mail others
        to: [incident.project.owner.email],
        ...message,
      }),
    });
    if (res.ok) await record("sent");
    else await record("failed", `Resend ${res.status}: ${await res.text()}`);
  } catch (e) {
    await record("failed", e instanceof Error ? e.message : "Unknown error");
  }
}

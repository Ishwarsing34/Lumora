"use client";

import { Button } from "@/components/ui/button";
import axios from "axios";
import { formatDistanceToNow } from "date-fns";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type Settings = { uptime: boolean; traffic: boolean; email: boolean };

const OPTIONS: { key: keyof Settings; label: string }[] = [
  { key: "uptime", label: "Site down" },
  { key: "traffic", label: "Unusual traffic" },
  { key: "email", label: "Email me" },
];

export function MonitorRow({
  project,
  monitor,
  lastOk,
}: {
  project: { id: string; name: string; domain: string };
  monitor: (Settings & { lastCheckedAt: string | null }) | null;
  lastOk: boolean | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const url = `/api/project/${project.id}/monitor`;

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      router.refresh();
    } catch (e) {
      toast.error(
        (axios.isAxiosError(e) && e.response?.data?.message) ||
          "Something went wrong. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const save = (enabled: boolean, next?: Settings) =>
    act(async () => {
      await axios.put(url, { enabled, ...next });
    });

  const check = () =>
    act(async () => {
      const { data } = await axios.post(url);
      if (data.opened.length) toast.error("Found a problem. See below.");
      else if (data.check && !data.check.ok) toast.error("Still down.");
      else toast.success("Everything looks fine.");
    });

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
      <div className="min-w-0 flex-1 basis-52">
        <p className="truncate font-bold">{project.name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {project.domain}
          {monitor?.lastCheckedAt && (
            <span suppressHydrationWarning>
              {" · "}
              {lastOk === null ? "checked" : lastOk ? "up" : "down"},{" "}
              {formatDistanceToNow(new Date(monitor.lastCheckedAt), {
                addSuffix: true,
              })}
            </span>
          )}
        </p>
      </div>
      {monitor && (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {OPTIONS.map((o) => (
            <label
              key={o.key}
              className="flex cursor-pointer items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                className="size-4 accent-ink"
                checked={monitor[o.key]}
                disabled={busy}
                onChange={(e) =>
                  save(true, {
                    uptime: monitor.uptime,
                    traffic: monitor.traffic,
                    email: monitor.email,
                    [o.key]: e.target.checked,
                  })
                }
              />
              {o.label}
            </label>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {monitor ? (
          <>
            <Button size="sm" variant="outline" disabled={busy} onClick={check}>
              {busy ? "Checking…" : "Check now"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => save(false)}
              aria-label={`Turn off alerts for ${project.name}`}
            >
              Turn off
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="lamp"
            disabled={busy}
            onClick={() => save(true)}
            aria-label={`Turn on alerts for ${project.name}`}
          >
            Turn on alerts
          </Button>
        )}
      </div>
    </li>
  );
}

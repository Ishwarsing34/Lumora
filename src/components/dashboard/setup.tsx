"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  FileDown,
  Globe,
  Link2,
  Loader2,
  Plug,
  RefreshCw,
  Share2,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useVerify } from "./health";
import { Panel } from "./shared";

function useOrigin() {
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_APP_URL ?? "");
  useEffect(
    () => setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin),
    [],
  );
  return origin.replace(/\/$/, "");
}

function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <Button
      size="sm"
      variant="glass"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        toast.success("Copied to clipboard");
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? <Check className="text-aurora-lime" /> : <Copy />} {label}
    </Button>
  );
}

export function InstallPanel({
  projectId,
  domain,
}: {
  projectId: string;
  domain: string;
}) {
  const origin = useOrigin();
  const snippet = `<script defer data-domain="${domain}" src="${origin}/tracking-script.js"></script>`;
  const custom = `window.lumora.event("cta", "Signup");`;
  const { data, loading, run } = useVerify(projectId);

  const Status = ({ ok, label }: { ok: boolean; label: string }) => (
    <li className="flex items-center gap-2 text-sm">
      {ok ? (
        <Check className="size-4 text-aurora-lime" />
      ) : (
        <XCircle className="size-4 text-aurora-coral" />
      )}
      {label}
    </li>
  );

  return (
    <Panel hue="violet" title="Install tracking" icon={<Plug />}>
      <div className="flex flex-col gap-4 p-4">
        <p className="text-sm text-muted-foreground">
          Paste this into the{" "}
          <code className="font-mono text-foreground">&lt;head&gt;</code> of
          every page. It is under 4 KB, sets no cookies and works with
          single-page apps.
        </p>
        <div className="group relative overflow-hidden rounded-xl border bg-background/60 p-4 font-mono text-[12.5px] leading-relaxed">
          <span className="text-aurora-coral">&lt;script</span>{" "}
          <span className="text-aurora-amber">defer</span>{" "}
          <span className="text-aurora-amber">data-domain</span>=
          <span className="text-aurora-lime">&quot;{domain}&quot;</span>{" "}
          <span className="text-aurora-amber">src</span>=
          <span className="text-aurora-lime">
            &quot;{origin}/tracking-script.js&quot;
          </span>
          <span className="text-aurora-coral">&gt;&lt;/script&gt;</span>
          <div className="absolute right-2 top-2 opacity-0 transition group-hover:opacity-100">
            <CopyButton text={snippet} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton text={snippet} label="Copy snippet" />
          <CopyButton text={custom} label="Copy custom event" />
          <Button size="sm" variant="aurora" onClick={run} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}{" "}
            Verify installation
          </Button>
        </div>
        {data && (
          <motion.ul
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass flex flex-col gap-1.5 rounded-xl p-3"
          >
            <Status
              ok={data.reachable}
              label={
                data.reachable
                  ? `${domain} is reachable`
                  : `Could not reach ${domain}`
              }
            />
            <Status
              ok={data.scriptFound}
              label="Script tag found on homepage"
            />
            <Status
              ok={data.domainMatches}
              label="data-domain matches this project"
            />
            <Status
              ok={data.receivingData}
              label="Events received in the last 24 h"
            />
          </motion.ul>
        )}
      </div>
    </Panel>
  );
}

export function SharePanel({
  projectId,
  isPublic: initialPublic,
  shareToken: initialToken,
}: {
  projectId: string;
  isPublic: boolean;
  shareToken: string | null;
}) {
  const origin = useOrigin();
  const router = useRouter();
  const [isPublic, setPublic] = useState(initialPublic);
  const [token, setToken] = useState(initialToken);
  const [busy, setBusy] = useState(false);
  const url = token ? `${origin}/share/${token}` : "";

  const update = async (enabled: boolean, regenerate = false) => {
    setBusy(true);
    try {
      const { data } = await axios.post(`/api/project/${projectId}/share`, {
        enabled,
        regenerate,
      });
      setPublic(data.isPublic);
      setToken(data.shareToken);
      toast.success(
        enabled
          ? regenerate
            ? "New link generated"
            : "Public dashboard enabled"
          : "Public dashboard disabled",
      );
      router.refresh();
    } catch {
      toast.error("Could not update sharing");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel hue="aqua" title="Share dashboard" icon={<Share2 />}>
      <div className="flex flex-col gap-4 p-4">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-medium">
              Public read-only link
            </span>
            <span className="block text-xs text-muted-foreground">
              Anyone with the link can view stats. Visitor data stays anonymous.
            </span>
          </span>
          <button
            role="switch"
            aria-checked={isPublic}
            disabled={busy}
            onClick={() => update(!isPublic)}
            className={cn(
              "relative h-6 w-11 shrink-0 rounded-full transition-colors",
              isPublic ? "bg-aurora-aqua" : "bg-muted",
            )}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className={cn(
                "absolute top-0.5 size-5 rounded-full bg-white shadow",
                isPublic ? "right-0.5" : "left-0.5",
              )}
            />
          </button>
        </label>
        {isPublic && url && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex flex-col gap-2"
          >
            <div className="glass flex items-center gap-2 rounded-lg px-3 py-2">
              <Link2 className="size-4 shrink-0 text-aurora-aqua" />
              <span className="truncate font-mono text-xs">{url}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={url} label="Copy link" />
              <Button size="sm" variant="ghost" asChild>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <Globe /> Open
                </a>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => update(true, true)}
                disabled={busy}
              >
                <RefreshCw /> Regenerate
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </Panel>
  );
}

export function ExportPanel({
  projectId,
  query,
  shareToken,
}: {
  projectId: string;
  query: string;
  shareToken?: string | null;
}) {
  const base = `/api/project/${projectId}/export?${query}${shareToken ? `&token=${shareToken}` : ""}`;
  return (
    <Panel hue="amber" title="Export data" icon={<FileDown />}>
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm text-muted-foreground">
          Download raw events for the selected date range (up to 50,000 rows).
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="glass" asChild>
            <a href={`${base}&format=csv`} download>
              <FileDown /> CSV
            </a>
          </Button>
          <Button size="sm" variant="glass" asChild>
            <a href={`${base}&format=json`} download>
              <FileDown /> JSON
            </a>
          </Button>
        </div>
      </div>
    </Panel>
  );
}

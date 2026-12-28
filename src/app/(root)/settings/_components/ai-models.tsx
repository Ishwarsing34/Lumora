"use client";

import { EmptyState, Panel } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AiProvider } from "@/lib/ai-models";
import { cn } from "@/lib/utils";
import { useSettingsTabStore } from "@/store/store";
import axios from "axios";
import { Bot, ShieldCheck, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type Credential = {
  provider: string;
  model: string;
  keyHint: string | null;
  monthlyLimitUsd: number;
  autoRun: boolean;
};
type Data = {
  credential: Credential | null;
  spentUsd: number;
  keysEnabled: boolean;
  agentEnabled: boolean;
  providers: AiProvider[];
};

const messageOf = (e: unknown) =>
  (axios.isAxiosError(e) && e.response?.data?.message) ||
  "Something went wrong. Try again.";

export function AiModels() {
  const { activeTab, setActiveTab } = useSettingsTabStore();
  const requested = useSearchParams().get("tab");
  useEffect(() => {
    if (requested === "ai") setActiveTab("ai");
  }, [requested, setActiveTab]);
  return activeTab === "ai" ? <AiModelsForm /> : null;
}

function AiModelsForm() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [provider, setProvider] = useState("anthropic");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [limit, setLimit] = useState("5");
  const [autoRun, setAutoRun] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get<Data>("/api/ai-credential");
      const c = data.credential;
      const p =
        data.providers.find((x) => x.id === c?.provider) ?? data.providers[0];
      setData(data);
      setProvider(p.id);
      setModel(
        p.models.some((m) => m.id === c?.model) ? c!.model : p.models[0].id,
      );
      setLimit(String(c?.monthlyLimitUsd ?? 5));
      setAutoRun(c?.autoRun ?? true);
      setApiKey("");
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (failed) {
    return (
      <EmptyState title="Couldn't load this" hint="Reload the page to retry." />
    );
  }
  if (!data) return <div className="shimmer h-80 rounded-2xl" />;

  const current = data.providers.find((p) => p.id === provider)!;
  const saved = data.credential;
  const hasKey = saved?.provider === provider && !!saved.keyHint;

  const save = async () => {
    setBusy(true);
    try {
      await axios.put("/api/ai-credential", {
        provider,
        model,
        apiKey: apiKey.trim() || undefined,
        monthlyLimitUsd: Number(limit),
        autoRun,
      });
      toast.success(
        apiKey ? "Key works. Agent is ready." : "AI settings saved",
      );
      await load();
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await axios.delete("/api/ai-credential");
      toast.success("Key deleted");
      await load();
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  return (
    <Panel title="Incident agent" icon={<Bot />}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="flex max-w-2xl flex-col gap-6 p-5"
      >
        <p className="text-muted-foreground">
          When something goes wrong on your website, an AI agent can look into
          it and tell you why. It runs on your own API key, so you pay the
          provider directly.
        </p>
        {!data.agentEnabled && (
          <p className="rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn">
            The agent service isn&apos;t connected to this server yet. You can
            save your settings, but investigations won&apos;t run.
          </p>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-bold">Provider</legend>
          <div className="flex flex-wrap gap-2">
            {data.providers.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === provider}
                onClick={() => {
                  setProvider(p.id);
                  setModel(p.models[0].id);
                  setApiKey("");
                }}
                className={cn(
                  "rounded-lg border-[1.5px] px-4 py-2 text-sm font-bold transition-colors",
                  p.id === provider
                    ? "border-line bg-lamp text-lamp-ink"
                    : "border-input hover:border-line",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-bold">Model</legend>
          <div className="divide-y divide-border rounded-xl border">
            {current.models.map((m) => (
              <label
                key={m.id}
                className="flex cursor-pointer items-center gap-3 p-3 text-sm"
              >
                <input
                  type="radio"
                  name="model"
                  value={m.id}
                  checked={model === m.id}
                  onChange={() => setModel(m.id)}
                  className="size-4 accent-ink"
                />
                <span className="flex-1">
                  <span className="font-bold">{m.label}</span>
                  <span className="block text-muted-foreground">{m.hint}</span>
                </span>
                {m.outputPrice > 0 && (
                  <span className="text-right text-xs text-muted-foreground">
                    ${m.inputPrice} in, ${m.outputPrice} out
                    <br />
                    per million tokens
                  </span>
                )}
              </label>
            ))}
          </div>
        </fieldset>

        {current.needsKey && (
          <>
            <div>
              <label htmlFor="ai-key" className="mb-2 block text-sm font-bold">
                API key
              </label>
              <Input
                id="ai-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                disabled={!data.keysEnabled}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  hasKey
                    ? `Saved, ends in ${saved.keyHint}. Paste to replace.`
                    : current.keyPlaceholder
                }
              />
              <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                {data.keysEnabled ? (
                  <span>
                    Encrypted before it&apos;s stored, and never shown again.{" "}
                    <a
                      href={current.keyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-signal underline underline-offset-2"
                    >
                      Get a key
                    </a>
                  </span>
                ) : (
                  "This server isn't set up to store keys yet."
                )}
              </p>
            </div>
            <div>
              <label
                htmlFor="ai-limit"
                className="mb-2 block text-sm font-bold"
              >
                Monthly limit (US$)
              </label>
              <Input
                id="ai-limit"
                type="number"
                min={0.5}
                max={1000}
                step={0.5}
                required
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                className="max-w-32"
              />
              <p className="mt-2 text-sm text-muted-foreground">
                About ${data.spentUsd.toFixed(2)} used this month. The agent
                stops when it reaches the limit; the last step can go slightly
                over.
              </p>
            </div>
          </>
        )}

        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={autoRun}
            onChange={(e) => setAutoRun(e.target.checked)}
            className="mt-0.5 size-4 accent-ink"
          />
          <span>
            <span className="font-bold">Investigate automatically</span>
            <span className="block text-muted-foreground">
              Start as soon as an incident opens, without asking.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="lamp" disabled={busy}>
            {busy ? "Checking…" : apiKey ? "Test and save" : "Save"}
          </Button>
          {saved && (
            <Button type="button" variant="ghost" onClick={remove}>
              <Trash2 /> {saved.keyHint ? "Delete key" : "Turn agent off"}
            </Button>
          )}
        </div>
      </form>
    </Panel>
  );
}

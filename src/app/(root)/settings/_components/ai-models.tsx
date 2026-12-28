"use client";

import { EmptyState, Panel } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AiProvider, ListedModel } from "@/lib/ai-models";
import type { AgentStatus as Status } from "@/lib/incidents";
import { cn } from "@/lib/utils";
import { useSettingsTabStore } from "@/store/store";
import axios from "axios";
import { Bot, Settings2, ShieldCheck, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AgentStatus } from "./agent-status";

type Credential = {
  provider: string;
  model: string;
  baseUrl: string | null;
  inputPrice: number;
  outputPrice: number;
  keyHint: string | null;
  monthlyLimitUsd: number;
  autoRun: boolean;
};
type Data = {
  credential: Credential | null;
  spentUsd: number;
  status: Status;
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
  const [baseUrl, setBaseUrl] = useState("");
  const [inputPrice, setInputPrice] = useState("");
  const [outputPrice, setOutputPrice] = useState("");
  const [listed, setListed] = useState<ListedModel[] | null>(null);
  const [listing, setListing] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [limit, setLimit] = useState("5");
  const [autoRun, setAutoRun] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get<Data>("/api/ai-credential");
      const c = data.credential;
      const p =
        data.providers.find((x) => x.id === c?.provider) ?? data.providers[0];
      setData(data);
      setProvider(p.id);
      setModel((p.id === c?.provider && c.model) || (p.models[0]?.id ?? ""));
      setBaseUrl(c?.baseUrl ?? "");
      setInputPrice(c ? String(c.inputPrice) : "");
      setOutputPrice(c ? String(c.outputPrice) : "");
      setListed(null);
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
  const known = current.models.find((m) => m.id === model.trim());
  const hasKey =
    saved?.provider === provider &&
    !!saved.keyHint &&
    (provider !== "custom" ||
      saved.baseUrl === baseUrl.trim().replace(/\/+$/, ""));

  const needsNewKey = current.needsKey && !hasKey && !apiKey.trim();

  const pickModel = (id: string) => {
    if (id === model) return;
    setModel(id);
    // Never carry one model's price over to another
    const match = listed?.find((m) => m.id === id);
    setInputPrice(String(match?.inputPrice ?? ""));
    setOutputPrice(String(match?.outputPrice ?? ""));
  };

  const access = {
    provider,
    baseUrl: provider === "custom" ? baseUrl.trim() : undefined,
    apiKey: apiKey.trim() || undefined,
  };

  const loadModels = async () => {
    setListing(true);
    try {
      const { data } = await axios.post<{ models: ListedModel[] }>(
        "/api/ai-credential/models",
        access,
      );
      if (data.models.length) {
        setListed(data.models);
        const match = data.models.find((m) => m.id === model);
        if (match?.inputPrice !== undefined) {
          setInputPrice(String(match.inputPrice));
          setOutputPrice(String(match.outputPrice ?? ""));
        }
      } else {
        toast.info("This service has no model list. Type the model's name.");
      }
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setListing(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await axios.put("/api/ai-credential", {
        ...access,
        model: model.trim(),
        ...(current.needsKey &&
          !known && {
            inputPrice: Number(inputPrice),
            outputPrice: Number(outputPrice),
          }),
        monthlyLimitUsd: Number(limit),
        autoRun,
      });
      if (data.verified) {
        toast.success(
          apiKey
            ? "Key works. Your agent is ready."
            : hasKey
              ? `AI settings saved. Still using your key ending in ${saved.keyHint}.`
              : "AI settings saved",
        );
      } else {
        toast.warning(
          "Saved, but the service doesn't list this model. Run an investigation to check it.",
        );
      }
      await load();
      setEditing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await axios.delete("/api/ai-credential");
      toast.success("The agent is off");
      setEditing(false);
      await load();
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  if (saved && !editing) {
    return (
      <Panel title="Incident agent" icon={<Bot />}>
        <AgentStatus
          status={data.status}
          autoRun={saved.autoRun}
          connected={data.agentEnabled}
          using={[
            data.providers.find((p) => p.id === saved.provider)?.label,
            saved.model,
            saved.keyHint && `key ending in ${saved.keyHint}`,
          ]
            .filter(Boolean)
            .join(" · ")}
          spending={
            saved.keyHint &&
            `About $${data.spentUsd.toFixed(2)} of your $${saved.monthlyLimitUsd} monthly limit used`
          }
        >
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditing(true)}
          >
            <Settings2 /> Change model or key
          </Button>
          <Button type="button" variant="ghost" onClick={remove}>
            <Trash2 /> {saved.keyHint ? "Delete key" : "Turn agent off"}
          </Button>
        </AgentStatus>
      </Panel>
    );
  }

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
          it and tell you why. Use any AI provider and model you like. It runs
          on your own API key, so you pay the provider directly.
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
                  const back = saved?.provider === p.id ? saved : null;
                  setModel(back?.model ?? p.models[0]?.id ?? "");
                  setBaseUrl(back?.baseUrl ?? "");
                  setInputPrice(back ? String(back.inputPrice) : "");
                  setOutputPrice(back ? String(back.outputPrice) : "");
                  setListed(null);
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

        {provider === "custom" && (
          <div>
            <label htmlFor="ai-url" className="mb-2 block text-sm font-bold">
              Service address
            </label>
            <Input
              id="ai-url"
              type="url"
              required
              pattern="https://.*"
              title="Starts with https://"
              value={baseUrl}
              onChange={(e) => {
                setBaseUrl(e.target.value);
                setListed(null);
              }}
              placeholder="https://api.example.com/v1"
            />
            <p className="mt-2 text-sm text-muted-foreground">
              Works with any service that follows OpenAI&apos;s chat format.
              Look for &ldquo;base URL&rdquo; in its docs.
            </p>
          </div>
        )}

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
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setListed(null);
                }}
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
                    {current.keyUrl && (
                      <a
                        href={current.keyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-signal underline underline-offset-2"
                      >
                        Get a key
                      </a>
                    )}
                  </span>
                ) : (
                  "This server isn't set up to store keys yet."
                )}
              </p>
            </div>

            <div>
              <label
                htmlFor="ai-model"
                className="mb-2 block text-sm font-bold"
              >
                Model
              </label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="ai-model"
                  list="ai-model-list"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  value={model}
                  onChange={(e) => pickModel(e.target.value)}
                  placeholder="Type a name or load the list"
                  className="min-w-0 flex-1 basis-60"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    listing ||
                    !(apiKey.trim() || hasKey) ||
                    (provider === "custom" && !baseUrl)
                  }
                  onClick={loadModels}
                >
                  {listing ? "Loading…" : "Load my models"}
                </Button>
              </div>
              <datalist id="ai-model-list">
                {(listed ?? current.models).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label ?? m.id}
                  </option>
                ))}
              </datalist>
              {current.models.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {current.models.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={model === m.id}
                      onClick={() => pickModel(m.id)}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-left text-sm transition-colors",
                        model === m.id
                          ? "border-line bg-lamp text-lamp-ink"
                          : "border-input hover:border-line",
                      )}
                    >
                      <span className="font-bold">{m.label}</span> · {m.hint}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-2 text-sm text-muted-foreground">
                {listed
                  ? `${listed.length} models found for your key. Click the box and start typing to search.`
                  : "Any model that can use tools works. Stronger models give better answers."}
              </p>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-bold">
                Price per million tokens (US$)
              </legend>
              {known ? (
                <p className="text-sm text-muted-foreground">
                  ${known.inputPrice} in, ${known.outputPrice} out
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-4">
                    {(
                      [
                        ["Input", inputPrice, setInputPrice],
                        ["Output", outputPrice, setOutputPrice],
                      ] as const
                    ).map(([label, value, set]) => (
                      <label key={label} className="text-sm">
                        <span className="mb-1 block">{label}</span>
                        <Input
                          type="number"
                          min={0}
                          max={10000}
                          step="any"
                          required
                          value={value}
                          onChange={(e) => set(e.target.value)}
                          className="w-32"
                        />
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Copy these from the provider&apos;s pricing page. Your
                    monthly limit depends on them, so with 0 it can&apos;t stop
                    the agent.
                  </p>
                </>
              )}
            </fieldset>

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

        {current.needsKey && !apiKey && (
          <p className="text-sm text-muted-foreground">
            {hasKey
              ? `The key box is empty, so saving keeps your current key, ending in ${saved.keyHint}.`
              : "Paste an API key above to save."}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="lamp" disabled={busy || needsNewKey}>
            {busy ? "Checking…" : apiKey ? "Test and save" : "Save changes"}
          </Button>
          {saved && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                load();
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Panel>
  );
}

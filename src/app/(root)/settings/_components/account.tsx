"use client";

import { Panel } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSettingsTabStore } from "@/store/store";
import axios from "axios";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Laptop,
  Moon,
  Palette,
  Plus,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Key = {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
};

export function AccountSettings({
  user,
}: {
  user: {
    name: string | null;
    email: string;
    image: string | null;
    role: string;
    projects: number;
    createdAt: string;
  };
}) {
  const { activeTab } = useSettingsTabStore();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (activeTab !== "account") return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel hue="violet" title="Profile" icon={<UserRound />}>
        <dl className="grid grid-cols-[120px_1fr] gap-y-3 p-5 text-sm">
          <dt className="text-muted-foreground">Name</dt>
          <dd>{user.name ?? "—"}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-mono text-xs leading-5">{user.email}</dd>
          <dt className="text-muted-foreground">Role</dt>
          <dd>
            <span className="rounded-full bg-aurora-violet/15 px-2 py-0.5 text-xs text-aurora-violet">
              {user.role}
            </span>
          </dd>
          <dt className="text-muted-foreground">Projects</dt>
          <dd className="font-mono">{user.projects}</dd>
          <dt className="text-muted-foreground">Member since</dt>
          <dd>
            {new Date(user.createdAt).toLocaleDateString(undefined, {
              dateStyle: "long",
            })}
          </dd>
        </dl>
      </Panel>

      <Panel hue="amber" title="Appearance" icon={<Palette />}>
        <div className="grid grid-cols-3 gap-3 p-5">
          {[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Laptop },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              aria-pressed={mounted && theme === t.id}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm transition",
                mounted && theme === t.id
                  ? "border-aurora-amber/60 bg-aurora-amber/10 text-foreground"
                  : "text-muted-foreground hover:border-foreground/20 hover:text-foreground",
              )}
            >
              <t.icon className="size-5" />
              {t.label}
            </button>
          ))}
        </div>
      </Panel>

      <div className="lg:col-span-2">
        <ApiKeys />
      </div>

      <div className="lg:col-span-2">
        <DangerZone email={user.email} />
      </div>
    </div>
  );
}

function ApiKeys() {
  const [keys, setKeys] = useState<Key[]>([]);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = () =>
    axios
      .get("/api/keys")
      .then((r) => setKeys(r.data.keys))
      .catch(() => null);
  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    if (!name.trim()) return toast.error("Give the key a name");
    try {
      const { data } = await axios.post("/api/keys", { name });
      setFresh(data.key);
      setName("");
      load();
    } catch (e) {
      toast.error(
        axios.isAxiosError(e)
          ? (e.response?.data?.message ?? "Failed")
          : "Failed",
      );
    }
  };

  const revoke = async (id: string) => {
    await axios.delete(`/api/keys/${id}`).catch(() => null);
    toast.success("Key revoked");
    load();
  };

  return (
    <Panel hue="aqua" title="API keys" icon={<KeyRound />}>
      <div className="flex flex-col gap-4 p-5">
        <p className="text-sm text-muted-foreground">
          Read-only access to{" "}
          <code className="font-mono text-foreground">
            GET /api/v1/stats?domain=…&amp;range=30d&amp;breakdown=page,source
          </code>{" "}
          with header{" "}
          <code className="font-mono text-foreground">
            Authorization: Bearer lm_…
          </code>
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
          className="flex gap-2"
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key name, e.g. Grafana"
            className="max-w-xs"
          />
          <Button type="submit" variant="aurora" size="sm" className="h-9">
            <Plus /> Create key
          </Button>
        </form>

        {fresh && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-2 rounded-xl border border-aurora-lime/40 bg-aurora-lime/10 p-3"
          >
            <p className="text-xs font-medium text-aurora-lime">
              Copy this key now — it won&apos;t be shown again.
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-md bg-background/70 px-2 py-1.5 font-mono text-xs">
                {fresh}
              </code>
              <Button
                size="sm"
                variant="glass"
                onClick={async () => {
                  await navigator.clipboard.writeText(fresh);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check /> : <Copy />}
              </Button>
            </div>
          </motion.div>
        )}

        <ul className="divide-y divide-border/60 rounded-xl border">
          {keys.length === 0 && (
            <li className="p-4 text-center text-sm text-muted-foreground">
              No API keys yet.
            </li>
          )}
          {keys.map((k) => (
            <li key={k.id} className="flex items-center gap-3 p-3 text-sm">
              <KeyRound className="size-4 text-aurora-aqua" />
              <span className="font-medium">{k.name}</span>
              <code className="font-mono text-xs text-muted-foreground">
                {k.prefix}…
              </code>
              <span className="ml-auto text-xs text-muted-foreground">
                {k.lastUsedAt
                  ? `used ${formatDistanceToNow(new Date(k.lastUsedAt))} ago`
                  : "never used"}
              </span>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Revoke ${k.name}`}
                onClick={() => revoke(k.id)}
                className="size-8 hover:text-aurora-coral"
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function DangerZone({ email }: { email: string }) {
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Panel hue="coral" title="Danger zone" icon={<AlertTriangle />}>
      <div className="flex flex-col gap-3 p-5">
        <p className="text-sm text-muted-foreground">
          Permanently delete your account, all projects and every recorded
          event. This cannot be undone. Type{" "}
          <span className="font-mono text-foreground">{email}</span> to confirm.
        </p>
        <div className="flex flex-wrap gap-2">
          <Input
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={email}
            className="max-w-xs"
            aria-label="Confirm email"
          />
          <Button
            variant="destructive"
            disabled={confirm !== email || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await axios.delete("/api/account", { data: { confirm } });
                toast.success("Account deleted");
                await signOut({ redirectTo: "/" });
              } catch {
                toast.error("Could not delete account");
                setBusy(false);
              }
            }}
          >
            <Trash2 /> Delete account
          </Button>
        </div>
      </div>
    </Panel>
  );
}

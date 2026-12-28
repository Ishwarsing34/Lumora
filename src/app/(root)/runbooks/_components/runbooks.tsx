"use client";

import { EmptyState, Panel } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

type Runbook = {
  id: string;
  title: string;
  body: string;
  projectId: string | null;
};
type Draft = Omit<Runbook, "id"> & { id?: string };

const EMPTY: Draft = { title: "", body: "", projectId: null };

export function Runbooks({
  runbooks,
  projects,
}: {
  runbooks: Runbook[];
  projects: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast.success(done);
      setDraft(null);
      router.refresh();
    } catch (e) {
      const message = axios.isAxiosError(e) && e.response?.data?.message;
      toast.error(message || "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, ...data } = draft;
    run(
      () =>
        id
          ? axios.put(`/api/runbooks/${id}`, data)
          : axios.post("/api/runbooks", data),
      "Saved. The agent can use it now.",
    );
  };

  const remove = (r: Runbook) => {
    if (!window.confirm(`Delete "${r.title}"? This can't be undone.`)) return;
    run(() => axios.delete(`/api/runbooks/${r.id}`), "Runbook deleted");
  };

  if (draft) {
    return (
      <Panel
        title={draft.id ? "Edit runbook" : "New runbook"}
        icon={<BookOpen />}
      >
        <form onSubmit={save} className="flex flex-col gap-4 p-5">
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Title
            <Input
              required
              autoFocus
              maxLength={120}
              placeholder="If the domain can't be found"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Website
            <select
              className="h-10 rounded-lg border-[1.5px] border-input bg-card px-3 font-normal"
              value={draft.projectId ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, projectId: e.target.value || null })
              }
            >
              <option value="">All my websites</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            What to do
            <Textarea
              required
              maxLength={10_000}
              className="min-h-48 font-normal"
              placeholder="Say what you'd see, then the steps to fix it. Don't include passwords: this text is sent to your AI model."
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" variant="lamp" disabled={busy}>
              {busy ? "Saving…" : "Save runbook"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDraft(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Panel>
    );
  }

  return (
    <Panel
      title="Your runbooks"
      icon={<BookOpen />}
      action={
        <Button size="sm" variant="lamp" onClick={() => setDraft(EMPTY)}>
          <Plus /> New runbook
        </Button>
      }
    >
      {runbooks.length === 0 ? (
        <EmptyState
          title="No runbooks yet"
          hint="Start with the last thing that broke: what you saw, and how you fixed it."
        />
      ) : (
        <ul className="divide-y divide-border">
          {runbooks.map((r) => (
            <li key={r.id} id={r.id} className="flex items-start gap-2 p-4">
              <div className="min-w-0 flex-1">
                <h3 className="font-bold">{r.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {projects.find((p) => p.id === r.projectId)?.name ??
                    "All websites"}
                </p>
                <p className="mt-2 max-w-prose whitespace-pre-wrap text-sm">
                  {r.body}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Edit ${r.title}`}
                onClick={() => setDraft(r)}
              >
                <Pencil />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Delete ${r.title}`}
                disabled={busy}
                onClick={() => remove(r)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

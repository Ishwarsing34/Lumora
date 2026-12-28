"use client";

import { Panel } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import { NotebookPen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

/** Where the owner writes what fixed it. This is how the agent learns. */
export function FixNote({
  incidentId,
  fix,
}: {
  incidentId: string;
  fix: string | null;
}) {
  const router = useRouter();
  const [text, setText] = useState(fix ?? "");
  const [editing, setEditing] = useState(!fix);
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.put(`/api/incidents/${incidentId}/fix`, { fix: text });
      toast.success(
        text.trim() ? "Saved. The agent will remember this." : "Note removed",
      );
      setEditing(!text.trim());
      router.refresh();
    } catch {
      toast.error("Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="What fixed it?"
      icon={<NotebookPen />}
      action={
        !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
        )
      }
    >
      {editing ? (
        <form onSubmit={save} className="flex flex-col gap-3 p-5">
          <p className="max-w-prose text-sm text-muted-foreground">
            A line or two is enough. If this happens again, the agent finds your
            note and tells you what worked.
          </p>
          <Textarea
            aria-label="What fixed it?"
            maxLength={2000}
            placeholder="The domain had expired. Renewed it at the registrar and it was back in 20 minutes."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button
            type="submit"
            size="sm"
            variant="lamp"
            className="w-fit"
            disabled={busy || text.trim() === (fix ?? "")}
          >
            {busy ? "Saving…" : "Save note"}
          </Button>
        </form>
      ) : (
        <p className="max-w-prose whitespace-pre-wrap p-5">{fix}</p>
      )}
    </Panel>
  );
}

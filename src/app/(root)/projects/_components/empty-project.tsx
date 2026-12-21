"use client";

import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { useModal } from "@/store/store";
import { Plus, Sparkles } from "lucide-react";

export const EmptyProject = () => {
  const { onOpen } = useModal();
  return (
    <Reveal className="gradient-border glass flex max-w-md flex-col items-center gap-4 rounded-3xl p-10 text-center">
      <div className="relative grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-aurora-violet to-aurora-coral shadow-[0_10px_40px_-10px_hsl(var(--aurora-violet))]">
        <Sparkles className="size-7 text-white" />
      </div>
      <h2 className="text-2xl font-semibold tracking-tight">
        Track your first{" "}
        <span className="font-serif italic text-aurora">website</span>
      </h2>
      <p className="text-sm text-muted-foreground">
        Add a project, paste one script tag, and watch visitors, goals and
        performance stream in — no cookies required.
      </p>
      <Button variant="aurora" onClick={() => onOpen("createProject")}>
        <Plus /> Create project
      </Button>
    </Reveal>
  );
};

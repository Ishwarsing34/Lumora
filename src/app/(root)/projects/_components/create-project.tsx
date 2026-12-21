"use client";

import { Button } from "@/components/ui/button";
import { useKeyboardShortcut, useModal } from "@/store/store";
import { Plus } from "lucide-react";

export const CreateProject = () => {
  const { onOpen } = useModal();
  useKeyboardShortcut();
  return (
    <Button variant="aurora" size="sm" onClick={() => onOpen("createProject")}>
      <Plus /> New project
      <kbd className="ml-1 rounded bg-white/20 px-1.5 font-mono text-[10px]">
        Ctrl M
      </kbd>
    </Button>
  );
};

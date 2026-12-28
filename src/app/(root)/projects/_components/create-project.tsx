"use client";

import { Button } from "@/components/ui/button";
import { useKeyboardShortcut, useModal } from "@/store/store";
import { Plus } from "lucide-react";

export const CreateProject = () => {
  const { onOpen } = useModal();
  useKeyboardShortcut();
  return (
    <Button variant="lamp" onClick={() => onOpen("createProject")}>
      <Plus /> New project
      <kbd className="ml-1 rounded bg-lamp-ink/10 px-1.5 text-xs max-sm:hidden">
        Ctrl M
      </kbd>
    </Button>
  );
};

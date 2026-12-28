"use client";

import { Button } from "@/components/ui/button";
import { useModal } from "@/store/store";
import { Plus } from "lucide-react";

export const EmptyProject = () => {
  const { onOpen } = useModal();
  return (
    <div className="sticker flex max-w-md flex-col items-start gap-4 rounded-2xl p-8">
      <h2 className="text-3xl font-bold">Add your first website</h2>
      <p className="text-muted-foreground">
        Tell Lumora the address, paste one line into your site, and your
        visitors start showing up here.
      </p>
      <Button
        variant="lamp"
        className="mt-2"
        onClick={() => onOpen("createProject")}
      >
        <Plus /> Create project
      </Button>
    </div>
  );
};

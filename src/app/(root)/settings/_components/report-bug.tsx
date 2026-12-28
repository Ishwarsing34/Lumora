"use client";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useModal } from "@/store/store";
import { useState, useCallback, memo, useEffect } from "react";
import { useRouter } from "next/navigation";

export const CreateBugReportModal = memo(() => {
  const { isOpen, type, onClose } = useModal();
  const router = useRouter();
  const [data, setData] = useState({
    title: "",
    description: "",
  });
  const [creating, setCreating] = useState(false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setData((prevData) => ({
        ...prevData,
        [e.target.name]: e.target.value,
      }));
    },
    [],
  );

  const onSubmit = useCallback(async () => {
    if (!data.title || !data.description) {
      return toast.error("Please fill all the fields");
    }
    setCreating(true);
    try {
      const res = await axios.post("/api/bug-report", data);
      if (!res.data.success) {
        return toast.error(res.data.message);
      }
      toast.success("Bug report in review.");
      router.refresh();
      onClose();
    } catch (error) {
      console.error("Error creating bug report:", error);
      toast.error("Failed to create bug report");
    } finally {
      setCreating(false);
    }
  }, [data, onClose, router]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        onSubmit();
      }
    };
    document.addEventListener("keydown", handleKeyPress);
    return () => document.removeEventListener("keydown", handleKeyPress);
  }, [onSubmit]);

  return (
    <Dialog
      open={isOpen && type === "createBugReport"}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="md:w-[600px] md:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Report New Bug
          </DialogTitle>
          <div className="h-full px-4 text-left">
            <div className="mt-3 flex flex-col items-stretch gap-3">
              <Input
                className="h-11 text-base"
                placeholder="Bug title"
                name="title"
                value={data.title}
                onChange={handleChange}
              />
            </div>
            <div className="mt-3 pb-2">
              <Textarea
                className="h-32 resize-none text-base"
                placeholder="Describe the bug..."
                name="description"
                value={data.description}
                onChange={handleChange}
              />
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="px-4 pt-3 border-border border-t">
          <button
            onClick={onClose}
            className="h-9 w-fit rounded-lg px-4 text-sm font-bold hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            className="h-9 w-fit rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/85"
          >
            {creating ? "Creating..." : "Create Report"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

CreateBugReportModal.displayName = "CreateBugReportModal";

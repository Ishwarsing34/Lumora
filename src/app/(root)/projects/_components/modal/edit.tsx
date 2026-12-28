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

export const EditModal = memo(() => {
  const { isOpen, type, onClose, data: modalData } = useModal();
  const router = useRouter();
  const [data, setData] = useState({
    name: "",
    domain: "",
    description: "",
  });
  const [updating, setUpdating] = useState(false);
  const [domainError, setDomainError] = useState("");

  useEffect(() => {
    if (modalData) {
      setData({
        name: modalData.name,
        domain: modalData.domain,
        description: modalData.description,
      });
    }
  }, [modalData]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;

      if (name === "domain") {
        // Remove any protocol or trailing slashes
        const cleanedValue = value
          .replace(/^(https?:\/\/)?(www\.)?/i, "")
          .replace(/\/.*$/, "");

        // Check if the domain has invalid characters
        const domainRegex =
          /^[a-zA-Z0-9]+([\-\.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
        const subdomainRegex =
          /^[a-zA-Z0-9]+([\-\.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z0-9]+([\-\.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
        const localhostRegex = /^localhost(:[0-9]+)?$/;
        if (
          value &&
          !domainRegex.test(cleanedValue) &&
          !subdomainRegex.test(cleanedValue) &&
          !localhostRegex.test(cleanedValue) &&
          value !== ""
        ) {
          setDomainError(
            "Please enter a valid domain (e.g., example.com or subdomain.example.com)",
          );
        } else {
          setDomainError("");
        }

        setData((prevData) => ({
          ...prevData,
          [name]: cleanedValue,
        }));
      } else {
        setData((prevData) => ({
          ...prevData,
          [name]: value,
        }));
      }
    },
    [],
  );

  const onSubmit = useCallback(async () => {
    if (!data.name || !data.domain || !data.description) {
      return toast.error("Please fill all the fields");
    }
    const domainRegex = /^[a-zA-Z0-9]+([\-\.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
    const subdomainRegex =
      /^[a-zA-Z0-9]+([\-\.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z0-9]+([\-\.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
    const localhostRegex = /^localhost(:[0-9]+)?$/;
    if (
      !domainRegex.test(data.domain) &&
      !subdomainRegex.test(data.domain) &&
      !localhostRegex.test(data.domain)
    ) {
      return toast.error(
        "Please enter a valid domain (e.g., example.com or subdomain.example.com)",
      );
    }

    setUpdating(true);
    try {
      const res = await axios.patch(`/api/project/${modalData?.id}`, data);
      if (!res.data.success) {
        return toast.error(res.data.message);
      }
      toast.success("Project updated successfully");
      router.refresh();
      onClose();
    } catch (error) {
      console.error("Error updating project:", error);
      toast.error("Failed to update project");
    } finally {
      setUpdating(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, modalData, onClose]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // only while this modal is open, and never from the multi-line description
      if (
        e.key === "Enter" &&
        isOpen &&
        type === "editProject" &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        onSubmit();
      }
    };
    document.addEventListener("keydown", handleKeyPress);
    return () => document.removeEventListener("keydown", handleKeyPress);
  }, [onSubmit, isOpen, type]);

  return (
    <Dialog
      open={isOpen && type === "editProject"}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="md:w-[600px] md:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit Project
          </DialogTitle>
          <div className="h-full px-4 text-left">
            <div className="mt-3 flex flex-col items-stretch gap-3">
              <Input
                className="h-11 text-base"
                placeholder="Project name"
                name="name"
                value={data.name}
                onChange={handleChange}
              />
              <Input
                className="h-11 text-base"
                placeholder="Domain (example.com)"
                name="domain"
                value={data.domain}
                onChange={handleChange}
              />
              {domainError && (
                <p className="mt-1 text-bad text-xs">{domainError}</p>
              )}
            </div>
            <div className="mt-3 pb-2">
              <Textarea
                className="h-32 resize-none text-base"
                placeholder="Write a description, a project brief..."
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
            {updating ? "Updating..." : "Update Project"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

EditModal.displayName = "EditModal";

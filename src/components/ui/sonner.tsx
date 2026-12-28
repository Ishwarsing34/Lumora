"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";
import { X, Check } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="group toaster"
      toastOptions={{
        classNames: {
          toast:
            "group toast !sticker group-[.toaster]:text-foreground group-[.toaster]:rounded-xl",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          success: "group-[.toaster]:border-l-good",
          error: "group-[.toaster]:border-l-bad",
        },
      }}
      icons={{
        success: (
          <div className="flex justify-center items-center bg-good mr-1 rounded-full w-5 h-5">
            <Check className="w-3 h-3 text-background" />
          </div>
        ),
        error: (
          <div className="flex justify-center items-center bg-bad mr-1 rounded-full w-5 h-5">
            <X className="w-3 h-3 text-background" />
          </div>
        ),
      }}
      {...props}
    />
  );
};

export { Toaster };

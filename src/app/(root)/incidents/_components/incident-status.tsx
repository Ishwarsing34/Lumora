import { cn } from "@/lib/utils";

export function IncidentStatus({ status }: { status: string }) {
  const open = status === "open";
  return (
    <span
      className={cn(
        "inline-flex w-20 justify-center rounded-md px-2 py-0.5 text-xs font-bold",
        open ? "bg-bad/10 text-bad" : "bg-good/10 text-good",
      )}
    >
      {open ? "Open" : "Resolved"}
    </span>
  );
}

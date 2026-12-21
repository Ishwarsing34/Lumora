"use client";

import { faviconUrl } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useState } from "react";

/** Site favicon with a graceful gradient-initial fallback when the icon can't be loaded. */
export function Favicon({
  domain,
  size = 16,
  className,
}: {
  domain: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size, fontSize: Math.max(8, size * 0.5) }}
        className={cn(
          "inline-grid shrink-0 place-items-center rounded-md bg-gradient-to-br from-aurora-violet to-aurora-coral font-semibold uppercase text-white",
          className,
        )}
      >
        {domain.replace(/^www\./, "").slice(0, 1)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={faviconUrl(domain)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      onLoad={(e) => e.currentTarget.naturalWidth <= 1 && setFailed(true)}
      className={cn("shrink-0", className)}
    />
  );
}

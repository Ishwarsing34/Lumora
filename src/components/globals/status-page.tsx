import { AuroraBackground } from "@/components/motion";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/** Full-screen status screen used by not-found and error boundaries. */
export function StatusPage({
  code,
  title,
  description,
  actions,
  footnote,
  fullScreen = true,
}: {
  code: string;
  title: ReactNode;
  description: ReactNode;
  actions: ReactNode;
  footnote?: ReactNode;
  fullScreen?: boolean;
}) {
  return (
    <main
      className={
        fullScreen
          ? "relative grid min-h-screen place-items-center overflow-hidden bg-background px-6"
          : "relative grid min-h-[70vh] place-items-center px-6"
      }
    >
      {fullScreen && <AuroraBackground intensity={0.6} />}
      <div className="relative z-10 flex max-w-lg flex-col items-center text-center">
        {fullScreen && (
          <Link
            href="/"
            className="mb-10 flex items-center gap-2"
            aria-label="Lumora home"
          >
            <Image src="/logo.svg" width={32} height={32} alt="" />
            <span className="text-lg font-semibold tracking-tight">Lumora</span>
          </Link>
        )}
        <p
          aria-hidden
          className="text-aurora select-none font-serif text-[clamp(6rem,22vw,11rem)] italic leading-none"
        >
          {code}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-muted-foreground">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {actions}
        </div>
        {footnote && (
          <p className="mt-6 font-mono text-xs text-muted-foreground">
            {footnote}
          </p>
        )}
      </div>
    </main>
  );
}

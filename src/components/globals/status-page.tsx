import { Logo } from "@/components/globals/logo";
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
      <div className="relative z-10 flex max-w-lg flex-col items-center text-center">
        {fullScreen && (
          <Link href="/" className="mb-10" aria-label="Lumora home">
            <Logo />
          </Link>
        )}
        <p
          aria-hidden
          className="select-none rounded-3xl bg-lamp px-8 text-[clamp(6rem,20vw,10rem)] font-bold leading-[1.1] tracking-[-0.05em] text-lamp-ink"
        >
          {code}
        </p>
        <h1 className="mt-8 text-3xl font-bold md:text-4xl">{title}</h1>
        <p className="mt-3 text-muted-foreground">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {actions}
        </div>
        {footnote && (
          <p className="mt-6 text-xs text-muted-foreground">{footnote}</p>
        )}
      </div>
    </main>
  );
}

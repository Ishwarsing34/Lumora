"use client";

import { AuroraBackground, LiveDot, Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type Props = {
  googleEnabled: boolean;
  demoEnabled: boolean;
  callbackUrl: string;
  errorMessage?: string | null;
};

export const SignInCard = ({
  googleEnabled,
  demoEnabled,
  callbackUrl,
  errorMessage,
}: Props) => {
  // One OAuth flow at a time: a second click would overwrite the PKCE
  // verifier cookie and Google would reject the first code.
  const [pending, setPending] = useState(false);

  // Pressing Back from Google restores this page from memory with the button
  // still locked; unlock it so the visitor can try again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setPending(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  return (
    <div className="grid min-h-screen w-full bg-background text-foreground lg:grid-cols-2">
      {/* brand panel */}
      <aside className="relative hidden overflow-hidden border-r border-border/60 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <AuroraBackground intensity={1.2} />
        <Link href="/" className="relative z-10 inline-flex items-center gap-2">
          <Image src="/logo.svg" width={28} height={28} alt="" />
          <span className="text-xl font-bold tracking-tight">Lumora</span>
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="font-serif text-5xl italic leading-[1.1] xl:text-6xl">
            Understand your audience,{" "}
            <span className="text-aurora pr-1">not their identity.</span>
          </p>
          <p className="mt-5 text-muted-foreground">
            Cookieless, real-time analytics that you fully own.
          </p>
        </div>

        <div className="relative z-10 h-28" aria-hidden>
          <div className="glass absolute bottom-14 left-0 flex animate-float items-center gap-2 rounded-full px-4 py-2 text-sm">
            <LiveDot className="size-2" />
            <span className="font-mono">12 visitors live</span>
          </div>
          <div className="glass absolute bottom-0 left-40 flex animate-float items-center gap-2 rounded-full px-4 py-2 text-sm [animation-delay:-3s]">
            <span className="font-mono text-aurora-lime">▲ 12.4%</span>
            <span className="text-muted-foreground">this week</span>
          </div>
        </div>
      </aside>

      {/* form panel */}
      <main className="relative flex items-center justify-center overflow-hidden px-4 py-16">
        <AuroraBackground className="lg:hidden" intensity={0.8} />
        <Link
          href="/"
          className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 lg:hidden"
        >
          <Image src="/logo.svg" width={24} height={24} alt="" />
          <span className="text-lg font-bold tracking-tight">Lumora</span>
        </Link>

        <Reveal className="relative z-10 w-full max-w-sm">
          <div className="glass gradient-border rounded-3xl p-8">
            <Image
              src="/logo.svg"
              width={36}
              height={36}
              alt=""
              className="mb-5"
            />
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome{" "}
              <span className="text-aurora pr-1 font-serif font-normal italic">
                back
              </span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to continue to your dashboard.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-lg border border-aurora-amber/40 bg-aurora-amber/10 p-3 text-center text-sm"
                >
                  {errorMessage}
                </p>
              )}

              {!googleEnabled && !demoEnabled && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-center text-sm text-destructive"
                >
                  No sign-in method is configured. Set AUTH_GOOGLE_ID and
                  AUTH_GOOGLE_SECRET in your environment.
                </p>
              )}

              {googleEnabled && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (pending) return;
                    setPending(true);
                    signIn("google", { redirectTo: callbackUrl }).catch(() =>
                      setPending(false),
                    );
                  }}
                >
                  <Button
                    type="submit"
                    disabled={pending}
                    aria-busy={pending}
                    className="h-11 w-full gap-2 bg-white text-neutral-900 hover:bg-neutral-200"
                  >
                    <svg
                      className="!size-5"
                      viewBox="0 0 24 24"
                      aria-hidden
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                    {pending ? "Redirecting to Google…" : "Sign in with Google"}
                  </Button>
                </form>
              )}

              {googleEnabled && demoEnabled && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  or
                  <span className="h-px flex-1 bg-border" />
                </div>
              )}

              {demoEnabled && (
                <Button
                  type="button"
                  variant="glass"
                  className="h-11 w-full"
                  onClick={() => signIn("demo", { redirectTo: callbackUrl })}
                >
                  Continue with demo account
                </Button>
              )}
            </div>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              We never sell your data and set no tracking cookies.
            </p>
          </div>
        </Reveal>
      </main>
    </div>
  );
};

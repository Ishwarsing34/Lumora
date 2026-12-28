"use client";

import { Logo } from "@/components/globals/logo";
import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useEffect, useState } from "react";

const BARS = [22, 30, 26, 42, 38, 55, 48, 64, 58, 82, 70, 100];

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
      <aside className="hidden flex-col justify-between bg-lamp p-12 text-lamp-ink lg:flex">
        <Link href="/" className="self-start">
          <Logo size={34} />
        </Link>
        <p className="max-w-lg text-6xl font-bold leading-[1] tracking-[-0.04em] xl:text-7xl">
          See what happens on your website.
        </p>
        <div className="flex h-40 items-end gap-2" aria-hidden>
          {BARS.map((h, i) => (
            <span
              key={i}
              className={`flex-1 rounded-t-md ${i === BARS.length - 1 ? "bg-white" : "bg-lamp-ink"}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </aside>

      {/* form panel */}
      <main className="relative flex items-center justify-center px-4 py-20">
        <Link href="/" className="absolute left-5 top-5 lg:hidden">
          <Logo />
        </Link>

        <div className="w-full max-w-sm">
          <div className="sticker rounded-2xl p-7 sm:p-8">
            <h1 className="text-4xl font-bold">Welcome back</h1>
            <p className="mt-2 text-muted-foreground">
              Sign in to see your visitors. New here? This creates your account
              too.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-sm"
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
                    variant="outline"
                    disabled={pending}
                    aria-busy={pending}
                    className="h-12 w-full gap-2.5 text-[15px]"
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
                  variant="outline"
                  className="h-12 w-full text-[15px]"
                  onClick={() => signIn("demo", { redirectTo: callbackUrl })}
                >
                  Continue with demo account
                </Button>
              )}
            </div>

            <p className="mt-6 text-sm text-muted-foreground">
              We never sell your data and set no tracking cookies.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

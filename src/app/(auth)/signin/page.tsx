import { env } from "@/lib/env";
import { signInErrorMessage } from "@/lib/auth-flow";
import type { Metadata } from "next";
import { SignInCard } from "./signin-card";

export const metadata: Metadata = { title: "Sign in" };

type Props = {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
};

export default async function SignInPage({ searchParams }: Props) {
  const { callbackUrl, error } = await searchParams;
  // only allow same-origin relative redirects
  const safeCallback =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/projects";

  return (
    <SignInCard
      googleEnabled={env.googleEnabled}
      demoEnabled={env.demoLoginEnabled}
      callbackUrl={safeCallback}
      errorMessage={signInErrorMessage(error)}
    />
  );
}

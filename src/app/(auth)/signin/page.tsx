import { env } from "@/lib/env";
import type { Metadata } from "next";
import { SignInCard } from "./signin-card";

export const metadata: Metadata = { title: "Sign in | Weblytics" };

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;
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
    />
  );
}

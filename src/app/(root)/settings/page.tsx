import { auth } from "@/auth";
import prisma from "@/lib/db";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountSettings } from "./_components/account";
import AllLogs from "./_components/all-logs";
import { AnimatedTabs } from "./_components/animated-tab";
import { Issues } from "./_components/issues";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

const SettingsPage = async () => {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      image: true,
      role: true,
      createdAt: true,
      _count: { select: { projects: true } },
    },
  });
  if (!user) redirect("/signin");

  const tabs = [
    { id: "account", label: "Account" },
    { id: "issues", label: "Bug reports" },
    { id: "logs", label: "Changelog" },
  ];

  return (
    <div className="flex w-full flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Settings
        </h1>
        <p className="text-muted-foreground">
          Manage your profile, appearance, API keys and account.
        </p>
      </div>
      <AnimatedTabs tabs={tabs} />
      <AccountSettings
        user={{
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          projects: user._count.projects,
          createdAt: user.createdAt.toISOString(),
        }}
      />
      <Suspense fallback={<div className="shimmer h-40 rounded-2xl" />}>
        <AllLogs />
      </Suspense>
      <Issues />
    </div>
  );
};

export default SettingsPage;

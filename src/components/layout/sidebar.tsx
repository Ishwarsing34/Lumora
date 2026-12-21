"use client";

import { ThemeToggle } from "@/components/globals/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import sidebarLinks from "@/config/sidebar";
import { useSidebar } from "@/contexts/sidebar-context";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Command, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Sidebar = ({ mobile = false }: { mobile?: boolean }) => {
  const { isCollapsed: collapsedPref, toggleSidebar } = useSidebar();
  const isCollapsed = !mobile && collapsedPref;
  const { data: session } = useSession();
  const pathname = usePathname();
  const name = session?.user?.name ?? "Guest";

  return (
    <aside
      className={cn(
        "relative flex h-full flex-col overflow-hidden border-r border-border/60 bg-card/40 backdrop-blur-xl transition-[width] duration-300",
        isCollapsed ? "w-[68px]" : "w-60",
      )}
    >
      {/* subtle aurora wash */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 -top-20 size-56 rounded-full bg-aurora-violet/20 blur-3xl"
      />

      <div
        className={cn(
          "relative flex items-center gap-2 p-4",
          isCollapsed ? "justify-center" : "justify-between",
        )}
      >
        {!isCollapsed && (
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" width={26} height={26} alt="" />
            <span className="text-lg font-semibold tracking-tight">Lumora</span>
          </Link>
        )}
        {!mobile && (
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleSidebar}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="size-8 text-muted-foreground"
          >
            {isCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        )}
      </div>

      {!isCollapsed && (
        <button
          onClick={() =>
            window.dispatchEvent(new CustomEvent("open-command-palette"))
          }
          className="glass relative mx-3 mb-3 flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-muted-foreground transition hover:text-foreground"
        >
          Search or jump to…
          <kbd className="ml-auto flex items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px]">
            <Command className="size-2.5" />K
          </kbd>
        </button>
      )}

      <nav className="relative flex-1 px-3" aria-label="Main">
        <ul className="flex flex-col gap-1">
          {sidebarLinks.map((link) => {
            const active = link.pattern.test(pathname);
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  title={isCollapsed ? link.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    isCollapsed && "justify-center px-0",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={mobile ? "nav-active-m" : "nav-active"}
                      className="absolute inset-0 -z-10 rounded-lg border border-aurora-violet/30 bg-gradient-to-r from-aurora-violet/20 to-aurora-aqua/5 shadow-[0_0_24px_-8px_hsl(var(--aurora-violet)/0.7)]"
                      transition={{
                        type: "spring",
                        bounce: 0.2,
                        duration: 0.5,
                      }}
                    />
                  )}
                  <Icon
                    size={16}
                    color={active ? link.iconColor : "currentColor"}
                  />
                  {!isCollapsed && <span>{link.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="relative border-t border-border/60 p-3">
        <div
          className={cn("flex items-center gap-3", isCollapsed && "flex-col")}
        >
          <Avatar className="size-9 ring-2 ring-aurora-violet/40">
            <AvatarImage src={session?.user?.image ?? undefined} alt="" />
            <AvatarFallback className="bg-gradient-to-br from-aurora-violet to-aurora-coral text-xs font-semibold text-white">
              {name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {session?.user?.email}
              </p>
            </div>
          )}
          <ThemeToggle className="size-8 shrink-0 text-muted-foreground" />
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ redirectTo: "/" })}
          className={cn(
            "mt-2 w-full justify-start text-muted-foreground hover:text-aurora-coral",
            isCollapsed && "justify-center px-0",
          )}
        >
          <LogOut />
          {!isCollapsed && "Sign out"}
        </Button>
      </div>
    </aside>
  );
};

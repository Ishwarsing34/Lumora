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
import { Logo } from "@/components/globals/logo";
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
        "slab relative flex h-full flex-col overflow-hidden border-r border-slab-line transition-[width] duration-200",
        isCollapsed ? "w-[68px]" : "w-60",
      )}
    >
      <div
        className={cn(
          "relative flex items-center gap-2 p-4",
          isCollapsed ? "justify-center" : "justify-between",
        )}
      >
        {!isCollapsed && (
          <Link href="/">
            <Logo size={28} />
          </Link>
        )}
        {!mobile && (
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleSidebar}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="size-9 text-slab-muted hover:bg-slab-raised hover:text-slab-foreground"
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
          className="mx-3 mb-4 flex items-center gap-2 rounded-lg bg-slab-raised px-3 py-2 text-sm text-slab-muted transition-colors hover:text-slab-foreground"
        >
          Search or jump to…
          <kbd className="ml-auto flex items-center gap-0.5 rounded bg-slab px-1.5 text-xs">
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
                    "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-bold transition-colors",
                    isCollapsed && "justify-center px-0",
                    active
                      ? "text-lamp-ink"
                      : "text-slab-muted hover:bg-slab-raised hover:text-slab-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={mobile ? "nav-active-m" : "nav-active"}
                      className="absolute inset-0 rounded-lg bg-lamp"
                      transition={{
                        type: "spring",
                        bounce: 0,
                        duration: 0.25,
                      }}
                    />
                  )}
                  <span className="relative">
                    <Icon size={18} />
                  </span>
                  {!isCollapsed && (
                    <span className="relative">{link.label}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-slab-line p-3">
        <div
          className={cn("flex items-center gap-3", isCollapsed && "flex-col")}
        >
          <Avatar className="size-9">
            <AvatarImage src={session?.user?.image ?? undefined} alt="" />
            <AvatarFallback className="bg-lamp text-sm font-bold text-lamp-ink">
              {name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{name}</p>
              <p className="truncate text-xs text-slab-muted">
                {session?.user?.email}
              </p>
            </div>
          )}
          <ThemeToggle className="size-9 shrink-0 text-slab-muted hover:bg-slab-raised hover:text-slab-foreground" />
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ redirectTo: "/" })}
          className={cn(
            "mt-2 w-full justify-start text-slab-muted hover:bg-slab-raised hover:text-slab-foreground",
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

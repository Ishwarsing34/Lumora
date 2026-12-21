"use client";

import { useModal } from "@/store/store";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  CalendarRange,
  FolderGit2,
  Home,
  LogOut,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

type Project = { name: string; domain: string };

function Item({
  icon,
  children,
  shortcut,
  onSelect,
  value,
}: {
  icon: ReactNode;
  children: ReactNode;
  shortcut?: string;
  onSelect: () => void;
  value?: string;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors data-[selected=true]:bg-aurora-violet/15 data-[selected=true]:text-foreground [&_svg]:size-4"
    >
      {icon}
      <span className="flex-1 truncate">{children}</span>
      {shortcut && (
        <kbd className="rounded border bg-muted px-1.5 font-mono text-[10px]">
          {shortcut}
        </kbd>
      )}
    </Command.Item>
  );
}

export function CommandPalette({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { onOpen } = useModal();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpenEvt = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpenEvt);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpenEvt);
    };
  }, []);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  const onProject = pathname.startsWith("/projects/");
  const setRange = (range: string) =>
    run(() => router.push(`${pathname}?range=${range}`, { scroll: false }));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-background/60 p-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18 }}
            className="gradient-border glass w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl"
          >
            <Command label="Command palette" loop>
              <div className="flex items-center gap-2 border-b border-border/60 px-4">
                <Search className="size-4 text-muted-foreground" />
                <Command.Input
                  autoFocus
                  placeholder="Search projects, actions…"
                  className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <kbd className="rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
                  ESC
                </kbd>
              </div>
              <Command.List className="max-h-[360px] overflow-y-auto p-2">
                <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                  No results.
                </Command.Empty>

                {projects.length > 0 && (
                  <Command.Group
                    heading="Projects"
                    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
                  >
                    {projects.map((p) => (
                      <Item
                        key={p.domain}
                        value={`${p.name} ${p.domain}`}
                        icon={<BarChart3 className="text-aurora-aqua" />}
                        onSelect={() =>
                          run(() =>
                            router.push(
                              `/projects/${encodeURIComponent(p.domain)}`,
                            ),
                          )
                        }
                      >
                        {p.name}{" "}
                        <span className="ml-1 font-mono text-xs opacity-60">
                          {p.domain}
                        </span>
                      </Item>
                    ))}
                  </Command.Group>
                )}

                {onProject && (
                  <Command.Group
                    heading="Date range"
                    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
                  >
                    {[
                      ["24h", "Last 24 hours"],
                      ["7d", "Last 7 days"],
                      ["30d", "Last 30 days"],
                      ["90d", "Last 90 days"],
                      ["12m", "Last 12 months"],
                    ].map(([r, l]) => (
                      <Item
                        key={r}
                        icon={<CalendarRange />}
                        onSelect={() => setRange(r)}
                      >
                        {l}
                      </Item>
                    ))}
                  </Command.Group>
                )}

                <Command.Group
                  heading="Actions"
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  <Item
                    icon={<Plus className="text-aurora-violet" />}
                    shortcut="Ctrl M"
                    onSelect={() =>
                      run(() => {
                        router.push("/projects");
                        onOpen("createProject");
                      })
                    }
                  >
                    New project
                  </Item>
                  <Item
                    icon={<FolderGit2 />}
                    onSelect={() => run(() => router.push("/projects"))}
                  >
                    All projects
                  </Item>
                  <Item
                    icon={<Settings />}
                    onSelect={() => run(() => router.push("/settings"))}
                  >
                    Settings & API keys
                  </Item>
                  <Item
                    icon={
                      resolvedTheme === "dark" ? (
                        <Sun className="text-aurora-amber" />
                      ) : (
                        <Moon />
                      )
                    }
                    onSelect={() =>
                      run(() =>
                        setTheme(resolvedTheme === "dark" ? "light" : "dark"),
                      )
                    }
                  >
                    Switch to {resolvedTheme === "dark" ? "light" : "dark"}{" "}
                    theme
                  </Item>
                  <Item
                    icon={<Home />}
                    onSelect={() => run(() => router.push("/"))}
                  >
                    Landing page
                  </Item>
                  <Item
                    icon={<LogOut className="text-aurora-coral" />}
                    onSelect={() => run(() => signOut({ redirectTo: "/" }))}
                  >
                    Sign out
                  </Item>
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

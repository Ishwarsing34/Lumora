"use client";

import { ThemeToggle } from "@/components/globals/theme-toggle";
import { Button } from "@/components/ui/button";
import { NAV_LINKS } from "@/config/nav";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-4">
      <motion.div
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "relative w-full transition-[max-width,box-shadow] duration-500",
          scrolled ? "max-w-3xl" : "max-w-5xl",
        )}
      >
        <nav
          aria-label="Main"
          className={cn(
            "glass flex items-center justify-between gap-2 rounded-full py-2 pl-4 pr-2 transition-all duration-500",
            scrolled
              ? "shadow-[0_8px_40px_-12px_hsl(var(--aurora-violet)/0.45)] backdrop-blur-2xl"
              : "shadow-none",
          )}
        >
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Image src="/logo.svg" width={26} height={26} alt="" priority />
            <span className="text-lg font-bold tracking-tight">Lumora</span>
          </Link>

          <ul className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((l) => (
              <li key={l.name}>
                <Link
                  href={l.link}
                  className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1">
            <ThemeToggle className="rounded-full" />
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="hidden rounded-full sm:inline-flex"
            >
              <Link href="/signin">Sign in</Link>
            </Button>
            <Button
              asChild
              variant="aurora"
              size="sm"
              className="hidden rounded-full px-4 sm:inline-flex"
            >
              <Link href="/projects">Get started</Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="glass mt-2 rounded-3xl p-3 md:hidden"
            >
              <ul className="flex flex-col">
                {NAV_LINKS.map((l) => (
                  <li key={l.name}>
                    <Link
                      href={l.link}
                      onClick={() => setOpen(false)}
                      className="block rounded-2xl px-4 py-3 text-base hover:bg-foreground/5"
                    >
                      {l.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button asChild variant="glass" className="rounded-2xl">
                  <Link href="/signin">Sign in</Link>
                </Button>
                <Button asChild variant="aurora" className="rounded-2xl">
                  <Link href="/projects">Get started</Link>
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </header>
  );
};

export default Navbar;

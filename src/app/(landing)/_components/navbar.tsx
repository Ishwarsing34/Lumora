"use client";

import { Logo } from "@/components/globals/logo";
import { ThemeToggle } from "@/components/globals/theme-toggle";
import { Button } from "@/components/ui/button";
import { NAV_LINKS } from "@/config/nav";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const Navbar = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b-[1.5px] border-line bg-background">
      <nav
        aria-label="Main"
        className="mx-auto flex h-[4.25rem] w-full max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-8"
      >
        <Link href="/" className="rounded-lg">
          <Logo />
        </Link>

        <ul className="hidden items-center lg:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.name}>
              <Link
                href={l.link}
                className="rounded-lg px-3.5 py-2 text-[15px] font-bold decoration-lamp decoration-[3px] underline-offset-[6px] hover:underline"
              >
                {l.name}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Button asChild variant="ghost" className="max-sm:hidden">
            <Link href="/signin">Sign in</Link>
          </Button>
          <Button asChild variant="lamp" className="max-sm:hidden">
            <Link href="/projects">Get started</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="!size-5" /> : <Menu className="!size-5" />}
          </Button>
        </div>
      </nav>

      {open && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full border-b-[1.5px] border-line bg-background px-4 pb-5 pt-2 lg:hidden"
        >
          <ul>
            {NAV_LINKS.map((l) => (
              <li key={l.name} className="border-b border-border">
                <Link
                  href={l.link}
                  onClick={() => setOpen(false)}
                  className="block py-3.5 text-lg font-bold"
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:hidden">
            <Button asChild variant="outline" size="lg">
              <Link href="/signin">Sign in</Link>
            </Button>
            <Button asChild variant="lamp" size="lg">
              <Link href="/projects">Get started</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;

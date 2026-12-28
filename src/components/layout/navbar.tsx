"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { Logo } from "@/components/globals/logo";
import Link from "next/link";
import { Sidebar } from "./sidebar";

export const Navbar = () => (
  <nav className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b-[1.5px] border-line bg-background px-4 py-2.5">
    <Link href="/projects">
      <Logo size={26} />
    </Link>
    <Sheet>
      <SheetTrigger asChild>
        <Button size="icon" variant="ghost" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 border-slab-line p-0">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <Sidebar mobile />
      </SheetContent>
    </Sheet>
  </nav>
);

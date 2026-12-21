"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Sidebar } from "./sidebar";

export const Navbar = () => (
  <nav className="glass fixed inset-x-0 top-0 z-30 flex items-center justify-between border-x-0 border-t-0 px-4 py-3">
    <Link href="/projects" className="flex items-center gap-2">
      <Image src="/logo.svg" width={24} height={24} alt="" />
      <span className="font-semibold tracking-tight">Lumora</span>
    </Link>
    <Sheet>
      <SheetTrigger asChild>
        <Button size="icon" variant="ghost" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 border-border p-0">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <Sidebar mobile />
      </SheetContent>
    </Sheet>
  </nav>
);

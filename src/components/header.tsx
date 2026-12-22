"use client";

import Link from "next/link";
import { Sparkles, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";

export function Header({ userMenu }: { userMenu?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center border-b bg-background/85 backdrop-blur">
      <div className="flex w-full items-center justify-between gap-4 px-4 sm:px-6 md:px-8">
        <SidebarTrigger className="md:hidden" />
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Button asChild variant="ghost" className="h-10 gap-2">
            <Link href="/marketplace">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Marketplace</span>
            </Link>
          </Button>
          <Button asChild className="h-10 gap-2 rounded-full px-5">
            <Link href="/smart-product-creator">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Create product</span>
            </Link>
          </Button>
          {userMenu}
        </div>
      </div>
    </header>
  );
}

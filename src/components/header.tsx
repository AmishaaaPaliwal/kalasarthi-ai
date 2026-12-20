"use client";

import Link from "next/link";
import { Sparkles, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 items-center border-b bg-background/95 shadow-xs backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex w-full items-center justify-between gap-4 px-4 sm:px-6 md:px-8">
        <div className="flex items-center gap-3">
          <SidebarTrigger className="md:hidden" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Button asChild variant="ghost" className="h-10 gap-2 font-medium">
            <Link href="/marketplace">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Marketplace</span>
            </Link>
          </Button>
          <Button asChild className="h-10 gap-2 font-medium">
            <Link href="/smart-product-creator">
              <Sparkles className="h-4 w-4" />
              <span>Create product</span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

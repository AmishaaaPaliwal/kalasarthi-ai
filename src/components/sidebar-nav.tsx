"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/icons";
import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { navItems } from "@/lib/nav";

function NavMenu({ pathname }: { pathname: string | null }) {
  const isActive = (path: string) =>
    pathname !== null && (path === "/" ? pathname === "/" : pathname.startsWith(path));

  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.path}>
          <SidebarMenuButton asChild isActive={isActive(item.path)}>
            <Link href={item.path}>
              <item.icon />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

// The current path is request data, so it streams in after the static shell.
function ActiveNavMenu() {
  return <NavMenu pathname={usePathname()} />;
}

export function SidebarNav() {
  return (
    <>
      <SidebarHeader>
        <Link href="/" className="flex items-center gap-2 px-2">
          <Logo className="size-6 shrink-0 text-primary sm:size-8" />
          <span className="truncate font-headline text-lg font-semibold sm:text-xl">KalaSarthi</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <Suspense fallback={<NavMenu pathname={null} />}>
          <ActiveNavMenu />
        </Suspense>
      </SidebarContent>
      <SidebarFooter>
        <p className="px-2 text-xs leading-relaxed text-sidebar-foreground/70 sm:text-sm">
          From Kanchipuram to California, every artisan deserves a digital twin.
        </p>
      </SidebarFooter>
    </>
  );
}

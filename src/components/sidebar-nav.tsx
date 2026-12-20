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
          <SidebarMenuButton
            asChild
            isActive={isActive(item.path)}
            className="h-10 rounded-lg px-3 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
          >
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
        <Link href="/" className="flex items-center gap-2 px-2 py-2">
          <Logo className="size-8 shrink-0 text-primary" />
          <span className="truncate font-headline text-2xl font-semibold">
            Kala<em className="text-primary">Sarthi</em>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-2">
        <Suspense fallback={<NavMenu pathname={null} />}>
          <ActiveNavMenu />
        </Suspense>
      </SidebarContent>
      <SidebarFooter>
        <div className="rounded-xl bg-accent p-3 text-accent-foreground">
          <p className="font-headline text-sm italic leading-snug">
            From Kanchipuram to California, every artisan deserves a digital twin.
          </p>
        </div>
      </SidebarFooter>
    </>
  );
}

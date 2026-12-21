"use client";

import { Header } from "@/components/header";
import { SidebarNav } from "@/components/sidebar-nav";
import { Sidebar, SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toaster";

export function AppShell({ children, userMenu }: { children: React.ReactNode; userMenu?: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarNav />
      </Sidebar>
      <SidebarInset className="min-w-0">
        <div className="flex min-h-screen min-w-0 flex-col bg-background">
          <Header userMenu={userMenu} />
          <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
        </div>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  );
}

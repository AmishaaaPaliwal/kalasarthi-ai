import { Boxes, LayoutDashboard, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  description: string;
  path: string;
  icon: LucideIcon;
};

export const navItems: NavItem[] = [
  {
    label: "Dashboard",
    description: "Your tools to empower your craft, all in one place.",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Product Creator",
    description: "Photo, voice story, fair price and AI-written listing, in four guided steps.",
    path: "/smart-product-creator",
    icon: Sparkles,
  },
  {
    label: "Inventory",
    description: "Track stock, publish drafts and archive old products.",
    path: "/inventory",
    icon: Boxes,
  },
  {
    label: "Marketplace",
    description: "See your published products the way buyers do.",
    path: "/marketplace",
    icon: ShoppingBag,
  },
];

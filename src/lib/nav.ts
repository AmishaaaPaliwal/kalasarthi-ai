import { LayoutDashboard, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  labelHi: string;
  description: string;
  path: string;
  icon: LucideIcon;
  color: string;
};

export const navItems: NavItem[] = [
  {
    label: "Dashboard",
    labelHi: "डैशबोर्ड",
    description: "Your tools to empower your craft, all in one place.",
    path: "/",
    icon: LayoutDashboard,
    color: "text-primary",
  },
  {
    label: "Product Creator",
    labelHi: "उत्पाद निर्माता",
    description: "AI-powered product creation for artisans: add a photo, tell your story by voice, and get a listing in English and Hindi.",
    path: "/smart-product-creator",
    icon: Sparkles,
    color: "text-orange-500",
  },
  {
    label: "Marketplace",
    labelHi: "बाज़ार",
    description: "Discover unique handcrafted products from talented artisans across India.",
    path: "/marketplace",
    icon: ShoppingBag,
    color: "text-green-600",
  },
];

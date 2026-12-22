import { BookOpenText, Boxes, Landmark, LayoutDashboard, Megaphone, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";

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
    label: "Marketing",
    description: "AI drafts Instagram posts; nothing goes out until you approve it.",
    path: "/marketing",
    icon: Megaphone,
  },
  {
    label: "Digital Khata",
    description: "Note sales and expenses by voice and see your monthly profit.",
    path: "/digital-khata",
    icon: BookOpenText,
  },
  {
    label: "Yojana Mitra",
    description: "Find government schemes and loans you qualify for, explained simply.",
    path: "/yojana-mitra",
    icon: Landmark,
  },
  {
    label: "Marketplace",
    description: "See your published products the way buyers do.",
    path: "/marketplace",
    icon: ShoppingBag,
  },
];

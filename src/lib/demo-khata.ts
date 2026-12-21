import { DEMO_UID } from "./auth/config";
import { todayISO, type KhataEntry } from "./khata";

type Seed = Omit<KhataEntry, "id" | "ownerId" | "createdAt" | "date"> & { daysAgo: number };

const seeds: Seed[] = [
  { daysAgo: 1, type: "sale", amount: 2800, quantity: 1, category: "marketplace", note: "Sold on KalaSarthi", productId: "demo-blue-pottery-vase", productName: "Blue Pottery Vase" },
  { daysAgo: 2, type: "expense", amount: 450, category: "materials", note: "Clay and glaze" },
  { daysAgo: 4, type: "sale", amount: 1600, quantity: 2, category: "local market", note: "Weekly haat", productId: "demo-banarasi-silk-dupatta", productName: "Banarasi Silk Dupatta" },
  { daysAgo: 6, type: "expense", amount: 300, category: "transport", note: "Tempo to the haat" },
  { daysAgo: 9, type: "sale", amount: 7000, quantity: 2, category: "exhibition", note: "Dilli Haat stall", productId: "demo-silver-earrings", productName: "Silver Earrings Set" },
  { daysAgo: 9, type: "expense", amount: 1200, category: "stall fees", note: "Exhibition stall rent" },
  { daysAgo: 14, type: "expense", amount: 180, category: "packaging", note: "Boxes and tissue paper" },
  { daysAgo: 33, type: "sale", amount: 8500, quantity: 1, category: "online order", note: "Order on WhatsApp", productId: "demo-traditional-necklace", productName: "Traditional Necklace" },
  { daysAgo: 38, type: "expense", amount: 2100, category: "materials", note: "Silver wire and beads" },
  { daysAgo: 45, type: "sale", amount: 3500, quantity: 1, category: "marketplace", note: "Sold on KalaSarthi", productId: "demo-ceramic-bowl-set", productName: "Traditional Ceramic Bowl Set" },
  { daysAgo: 64, type: "sale", amount: 5000, quantity: 2, category: "exhibition", note: "Diwali mela", productId: "demo-kanchipuram-silk-saree", productName: "Pure Kanchipuram Silk Saree" },
  { daysAgo: 66, type: "expense", amount: 1500, category: "stall fees", note: "Diwali mela stall" },
  { daysAgo: 70, type: "expense", amount: 900, category: "tools", note: "New carving chisels" },
  { daysAgo: 96, type: "sale", amount: 1500, quantity: 5, category: "local market", note: "Spice boxes at the haat", productId: "demo-wooden-spice-box", productName: "Traditional Wooden Spice Box" },
  { daysAgo: 100, type: "expense", amount: 700, category: "materials", note: "Sheesham wood" },
  { daysAgo: 128, type: "sale", amount: 2400, quantity: 4, category: "local market", note: "Wall hangings", productId: "demo-artisan-wall-hanging", productName: "Artisan Wall Hanging" },
  { daysAgo: 131, type: "expense", amount: 650, category: "materials", note: "Cotton thread and dyes" },
  { daysAgo: 158, type: "sale", amount: 2800, quantity: 1, category: "marketplace", note: "Sold on KalaSarthi", productId: "demo-blue-pottery-vase", productName: "Blue Pottery Vase" },
  { daysAgo: 160, type: "expense", amount: 400, category: "transport", note: "Courier to Pune" },
];

/** Sample ledger entries dated relative to today, so a fresh deploy shows a lived-in khata. */
export function demoKhata(now = Date.now()): KhataEntry[] {
  return seeds.map(({ daysAgo, ...rest }, i) => {
    const at = now - daysAgo * 86_400_000;
    return { ...rest, ownerId: DEMO_UID, id: `demo-khata-${i + 1}`, date: todayISO(new Date(at)), createdAt: at };
  });
}

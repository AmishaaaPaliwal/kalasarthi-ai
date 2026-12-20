"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, Search, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES, type Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

const CATEGORY_TILES = [
  { name: "Textiles", icon: "🧵" },
  { name: "Jewelry", icon: "💍" },
  { name: "Pottery", icon: "🏺" },
  { name: "Handicrafts", icon: "🎨" },
  { name: "Metalwork", icon: "⚒️" },
  { name: "Woodwork", icon: "🪵" },
];

type Sort = "newest" | "price-low" | "price-high" | "name";

const selectClass =
  "h-12 w-full rounded-lg border border-border bg-card px-3 text-sm shadow-xs outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

export function MarketplaceView({ products, now }: { products: Product[]; now: number }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState<Sort>("newest");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return [p.name, p.description, p.craft, p.region, p.artisanName, p.category, ...p.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    const sorters: Record<Sort, (a: Product, b: Product) => number> = {
      newest: (a, b) => b.createdAt - a.createdAt,
      "price-low": (a, b) => a.price - b.price,
      "price-high": (a, b) => b.price - a.price,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return list.sort(sorters[sortBy]);
  }, [products, query, category, sortBy]);

  const filtering = query !== "" || category !== "all";
  const clear = () => {
    setQuery("");
    setCategory("all");
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 text-center sm:mb-12">
          <p className="mb-2 flex items-center justify-center gap-2 text-sm font-medium uppercase tracking-widest text-primary">
            <ShoppingBag className="size-4" /> Marketplace
          </p>
          <h1 className="mb-4 font-headline text-4xl sm:text-5xl">
            Handmade in India, <em className="text-primary">made for you.</em>
          </h1>
          <p className="mx-auto mb-4 max-w-2xl px-4 text-sm text-muted-foreground sm:mb-6 sm:text-base lg:text-lg">
            Discover unique handcrafted products from talented artisans across India
          </p>
          <Button asChild className="rounded-full">
            <Link href="/smart-product-creator">
              <Sparkles className="mr-2 h-4 w-4" />
              Sell your craft
            </Link>
          </Button>
        </div>

        <div className="mb-8 sm:mb-12">
          <h2 className="mb-4 text-center font-headline text-2xl sm:mb-6">Shop by category</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {CATEGORY_TILES.map((tile) => {
              const value = tile.name.toLowerCase();
              const selected = category === value;
              return (
                <button
                  key={tile.name}
                  type="button"
                  onClick={() => setCategory(selected ? "all" : value)}
                  aria-pressed={selected}
                  className={`rounded-2xl border p-4 text-center transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-5 ${
                    selected ? "border-success/40 bg-accent text-accent-foreground" : "bg-card"
                  }`}
                >
                  <div className="mb-2 text-2xl sm:text-3xl">{tile.icon}</div>
                  <div className="text-sm font-semibold sm:text-base">{tile.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-6 space-y-4 sm:mb-8">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search products, categories, or tags..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search products"
                className="h-14 rounded-xl border-border bg-card pl-12 text-base shadow-lg focus:border-primary focus:ring-primary/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className={selectClass}>
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as Sort)} aria-label="Sort by" className={selectClass}>
                <option value="newest">🆕 Newest First</option>
                <option value="price-low">💰 Price: Low to High</option>
                <option value="price-high">💎 Price: High to Low</option>
                <option value="name">🔤 Name A-Z</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:p-4">
            <p className="text-sm font-medium text-muted-foreground sm:text-base">
              {filtered.length} {filtered.length === 1 ? "product" : "products"} found
            </p>
            {filtering && (
              <Button variant="outline" size="sm" onClick={clear} className="w-full border-primary/30 text-primary hover:bg-primary/10 sm:w-auto">
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-border bg-card py-12 text-center shadow-lg sm:py-16">
            <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground sm:h-16 sm:w-16" />
            <h3 className="mb-2 text-lg font-semibold text-foreground sm:text-xl">No products found</h3>
            <p className="mb-6 px-4 text-sm text-muted-foreground sm:text-base">Try adjusting your search or filter criteria</p>
            <Button onClick={clear} className="rounded-full">
              View All Products
            </Button>
          </div>
        ) : (
          <div>
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-headline text-2xl">{filtering ? "Search Results" : "All Products"}</h2>
                {!filtering && <p className="mt-1 text-sm text-muted-foreground">Look for ✨ new products</p>}
              </div>
              <div className="text-sm text-muted-foreground">Showing {filtered.length} products</div>
            </div>
            <div className="marketplace-grid">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} now={now} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

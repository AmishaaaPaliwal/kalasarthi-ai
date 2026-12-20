"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, Search, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES, type Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

const CATEGORY_TILES = [
  { name: "Textiles", icon: "🧵", color: "from-purple-400 to-pink-400" },
  { name: "Jewelry", icon: "💍", color: "from-yellow-400 to-orange-400" },
  { name: "Pottery", icon: "🏺", color: "from-blue-400 to-cyan-400" },
  { name: "Handicrafts", icon: "🎨", color: "from-green-400 to-emerald-400" },
  { name: "Metalwork", icon: "⚒️", color: "from-gray-400 to-slate-400" },
  { name: "Woodwork", icon: "🪵", color: "from-amber-400 to-yellow-400" },
];

type Sort = "newest" | "price-low" | "price-high" | "name";

const selectClass =
  "h-12 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm shadow-xs outline-hidden focus:border-orange-300 focus:ring-2 focus:ring-orange-200";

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
    <div className="-m-4 min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 md:-m-8">
      <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-8 text-center sm:mb-12">
          <div className="mb-4 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
            <ShoppingBag className="h-8 w-8 shrink-0 text-orange-600 sm:h-10 sm:w-10" />
            <h1 className="text-center text-2xl font-bold text-gray-900 sm:text-3xl lg:text-4xl">Artisan Marketplace</h1>
          </div>
          <p className="mx-auto mb-4 max-w-2xl px-4 text-sm text-gray-600 sm:mb-6 sm:text-base lg:text-lg">
            Discover unique handcrafted products from talented artisans across India
          </p>
          <Button asChild className="bg-orange-600 hover:bg-orange-700">
            <Link href="/smart-product-creator">
              <Sparkles className="mr-2 h-4 w-4" />
              Sell your craft
            </Link>
          </Button>
        </div>

        <div className="mb-8 sm:mb-12">
          <h2 className="mb-4 text-center text-xl font-bold text-gray-900 sm:mb-6 sm:text-2xl">Shop by Category</h2>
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
                  className={`group relative overflow-hidden rounded-xl p-4 text-center transition-all duration-300 hover:scale-105 hover:shadow-xl sm:p-6 ${
                    selected ? "ring-2 ring-orange-400 ring-offset-2" : ""
                  }`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${tile.color} opacity-90 transition-opacity group-hover:opacity-100`} />
                  <div className="relative z-10">
                    <div className="mb-2 text-2xl sm:text-3xl">{tile.icon}</div>
                    <div className="text-sm font-semibold text-white sm:text-base">{tile.name}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-6 space-y-4 sm:mb-8">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                type="search"
                placeholder="Search products, categories, or tags..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search products"
                className="h-14 rounded-xl border-gray-200 bg-white pl-12 text-base shadow-lg focus:border-orange-300 focus:ring-orange-200"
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

          <div className="flex flex-col justify-between gap-3 rounded-lg border border-gray-100 bg-white p-3 shadow-xs sm:flex-row sm:items-center sm:p-4">
            <p className="text-sm font-medium text-gray-600 sm:text-base">
              {filtered.length} {filtered.length === 1 ? "product" : "products"} found
            </p>
            {filtering && (
              <Button variant="outline" size="sm" onClick={clear} className="w-full border-orange-200 text-orange-600 hover:bg-orange-50 sm:w-auto">
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white py-12 text-center shadow-lg sm:py-16">
            <Package className="mx-auto mb-4 h-12 w-12 text-gray-400 sm:h-16 sm:w-16" />
            <h3 className="mb-2 text-lg font-semibold text-gray-900 sm:text-xl">No products found</h3>
            <p className="mb-6 px-4 text-sm text-gray-600 sm:text-base">Try adjusting your search or filter criteria</p>
            <Button onClick={clear} className="bg-orange-600 hover:bg-orange-700">
              View All Products
            </Button>
          </div>
        ) : (
          <div>
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">{filtering ? "Search Results" : "All Products"}</h2>
                {!filtering && <p className="mt-1 text-sm text-gray-600">Look for ✨ new products</p>}
              </div>
              <div className="text-sm text-gray-500">Showing {filtered.length} products</div>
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

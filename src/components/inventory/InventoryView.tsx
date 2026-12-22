"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Archive, Boxes, Eye, FileText, IndianRupee, Loader2, Package, Search, Send, Sparkles, Store, Volume2 } from "lucide-react";
import { ProductImage } from "@/components/marketplace/ProductImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import { InstagramPanel } from "./InstagramPanel";
import { formatPrice } from "@/lib/format";
import type { Product, ProductStatus, ProductUpdate } from "@/lib/types";
import { cn } from "@/lib/utils";

const LOW_STOCK = 2;

const TABS: { status: ProductStatus; label: string; icon: typeof Store }[] = [
  { status: "published", label: "Published", icon: Store },
  { status: "draft", label: "Drafts", icon: FileText },
  { status: "archived", label: "Archived", icon: Archive },
];

const statusStyle: Record<ProductStatus, string> = {
  published: "bg-accent text-accent-foreground",
  draft: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-100",
  archived: "bg-secondary text-muted-foreground",
};

export function InventoryView({
  initialProducts,
  initialTab,
  initialOpen,
  instagramConnected,
}: {
  initialProducts: Product[];
  initialTab: ProductStatus;
  initialOpen: string | null;
  instagramConnected: boolean;
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [tab, setTab] = useState<ProductStatus>(initialTab);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(initialOpen);
  const [busy, setBusy] = useState<string | null>(null);

  const open = products.find((p) => p.id === openId) ?? null;
  const live = products.filter((p) => p.status !== "archived");
  const stats = [
    { label: "Total products", value: live.length, note: `${products.filter((p) => p.status === "published").length} published`, icon: Package },
    { label: "Total stock", value: live.reduce((n, p) => n + p.stock, 0), note: "items in inventory", icon: Boxes },
    {
      label: "Low stock",
      value: live.filter((p) => p.stock <= LOW_STOCK).length,
      note: `${LOW_STOCK} or fewer left`,
      icon: AlertTriangle,
      warn: true,
    },
    { label: "Drafts", value: products.filter((p) => p.status === "draft").length, note: "waiting to publish", icon: FileText },
  ];

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.status === tab)
      .filter((p) => !q || [p.name, p.category, p.craft, ...p.tags].join(" ").toLowerCase().includes(q));
  }, [products, tab, query]);

  async function update(id: string, change: ProductUpdate, message: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProducts((list) => list.map((p) => (p.id === id ? (data as Product) : p)));
      toast({ title: message, variant: "success" });
      router.refresh();
    } catch (e) {
      toast({ title: "Update failed", description: e instanceof Error ? e.message : undefined, variant: "error" });
    } finally {
      setBusy(null);
    }
  }

  const setStatus = (p: Product, status: ProductStatus) =>
    update(
      p.id,
      { status },
      status === "published" ? `${p.name} is now live` : status === "archived" ? `${p.name} archived` : `${p.name} moved to drafts`,
    );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Inventory</p>
          <h1 className="font-headline text-3xl sm:text-4xl">
            Your products, <em className="text-primary">all in one place.</em>
          </h1>
        </div>
        <Button asChild>
          <Link href="/smart-product-creator">
            <Sparkles /> Create product
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={cn("rounded-2xl border bg-card p-4", s.warn && s.value > 0 && "border-amber-200 bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/30")}>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              {s.label}
              <s.icon className={cn("size-4", s.warn && s.value > 0 ? "text-amber-600" : "text-primary")} />
            </div>
            <p className="mt-1 font-headline text-3xl font-semibold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-secondary p-1" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.status}
                type="button"
                role="tab"
                aria-selected={tab === t.status}
                onClick={() => setTab(t.status)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  tab === t.status ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon className="size-4" />
                {t.label} ({products.filter((p) => p.status === t.status).length})
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" className="pl-9" aria-label="Search products" />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="py-14 text-center text-muted-foreground">
            <Package className="mx-auto mb-3 size-10" />
            <p>No {tab} products{query && " match your search"}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 font-medium">Product</th>
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Stock</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-3">
                      <button type="button" onClick={() => setOpenId(p.id)} className="flex items-center gap-3 text-left">
                        <span className="size-11 shrink-0 overflow-hidden rounded-lg bg-secondary">
                          <ProductImage src={p.imageUrl} alt="" />
                        </span>
                        <span>
                          <span className="block font-medium hover:text-primary">{p.name}</span>
                          <span className="text-muted-foreground">{formatPrice(p.price)}</span>
                        </span>
                      </button>
                    </td>
                    <td className="py-3 capitalize">{p.category}</td>
                    <td className="py-3">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", statusStyle[p.status])}>{p.status}</span>
                    </td>
                    <td className="py-3">
                      <StockInput product={p} disabled={busy === p.id} onSave={(stock) => update(p.id, { stock }, `Stock for ${p.name} set to ${stock}`)} />
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1">
                        {p.status !== "published" && (
                          <Button size="sm" variant="outline" disabled={busy === p.id} onClick={() => setStatus(p, "published")}>
                            <Send /> Publish
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" onClick={() => setOpenId(p.id)} aria-label={`View ${p.name}`}>
                          <Eye />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        {open && (
          <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-headline text-2xl">{open.name}</DialogTitle>
              <DialogDescription>Product details and listing status</DialogDescription>
            </DialogHeader>
            <ProductDetailBody product={open} />
            {open.status !== "archived" && (
              <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
                <RecordSale
                  product={open}
                  onSold={(stock) => {
                    setProducts((list) => list.map((p) => (p.id === open.id ? { ...p, stock } : p)));
                    router.refresh();
                  }}
                />
                <InstagramPanel
                  key={open.id}
                  product={open}
                  connected={instagramConnected}
                  onPosted={(updated) => setProducts((list) => list.map((p) => (p.id === updated.id ? updated : p)))}
                />
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              {open.status === "published" && (
                <Button asChild variant="outline">
                  <Link href={`/marketplace/products/${open.id}`}>
                    <Store /> View in marketplace
                  </Link>
                </Button>
              )}
              {open.status !== "published" && (
                <Button disabled={busy === open.id} onClick={() => setStatus(open, "published")} className="bg-success hover:bg-success/90">
                  {busy === open.id ? <Loader2 className="animate-spin" /> : <Send />} Publish
                </Button>
              )}
              {open.status === "published" && (
                <Button variant="outline" disabled={busy === open.id} onClick={() => setStatus(open, "draft")}>
                  Unpublish
                </Button>
              )}
              {open.status !== "archived" && (
                <Button variant="outline" disabled={busy === open.id} onClick={() => setStatus(open, "archived")} className="text-red-700 hover:text-red-800">
                  <Archive /> Archive
                </Button>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

/** Sells some units: lowers stock and adds the sale to the Digital Khata. */
function RecordSale({ product, onSold }: { product: Product; onSold: (stock: number) => void }) {
  const [quantity, setQuantity] = useState("1");
  const [saving, setSaving] = useState(false);
  const q = Math.max(1, Math.round(Number(quantity) || 1));

  async function sell() {
    setSaving(true);
    try {
      const { stock } = await postJson<{ stock: number }>(`/api/products/${product.id}/sale`, {
        amount: product.price * q,
        quantity: q,
        category: "marketplace",
        note: "Recorded from inventory",
      });
      onSold(stock);
      setQuantity("1");
      toast({ title: "Sale recorded in your khata", description: `${stock} left in stock.`, variant: "success" });
    } catch (e) {
      toast({ title: "Couldn't record the sale", description: e instanceof Error ? e.message : undefined, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="h-fit space-y-3 rounded-2xl border bg-secondary/40 p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        <IndianRupee className="size-4 text-primary" /> Record a sale
      </h3>
      <p className="text-sm text-muted-foreground">Sold one offline? Stock goes down and the sale is added to your Digital Khata.</p>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={1}
          max={product.stock}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="w-20 bg-background"
          aria-label="Quantity sold"
        />
        <Button type="button" onClick={sell} disabled={saving || product.stock < q}>
          {saving ? <Loader2 className="animate-spin" /> : <IndianRupee />} Sold for {formatPrice(product.price * q)}
        </Button>
      </div>
      {product.stock < q && <p className="text-xs text-amber-700">Only {product.stock} in stock.</p>}
      <Link href="/digital-khata" className="inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
        Open Digital Khata
      </Link>
    </section>
  );
}

function StockInput({ product, disabled, onSave }: { product: Product; disabled: boolean; onSave: (stock: number) => void }) {
  const [value, setValue] = useState(String(product.stock));
  const n = Number(value);
  const changed = value !== "" && Number.isInteger(n) && n >= 0 && n !== product.stock;
  return (
    <div className="flex items-center gap-1.5">
      {product.stock <= LOW_STOCK && <AlertTriangle className="size-4 text-amber-500" aria-label="Low stock" />}
      <Input
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && changed && onSave(n)}
        className="h-8 w-16"
        aria-label={`Stock for ${product.name}`}
      />
      {changed && (
        <Button size="sm" variant="outline" className="h-8" disabled={disabled} onClick={() => onSave(n)}>
          Save
        </Button>
      )}
    </div>
  );
}

function ProductDetailBody({ product }: { product: Product }) {
  const tts = useSpeechSynthesis(product.storyLanguage);
  const hindi = product.storyLanguage.startsWith("hi");
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.2fr]">
      <div className="space-y-3">
        <div className="aspect-square overflow-hidden rounded-2xl bg-secondary">
          <ProductImage src={product.imageUrl} alt={product.name} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="capitalize">{product.category}</Badge>
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", statusStyle[product.status])}>{product.status}</span>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted-foreground">Price</dt>
          <dd className="font-semibold">{formatPrice(product.price)}</dd>
          <dt className="text-muted-foreground">Stock</dt>
          <dd>{product.stock} {product.stock === 1 ? "unit" : "units"}</dd>
          <dt className="text-muted-foreground">Artisan</dt>
          <dd>{product.artisanName}</dd>
          {product.region && (
            <>
              <dt className="text-muted-foreground">Made in</dt>
              <dd>{product.region}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Created</dt>
          <dd>{new Date(product.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</dd>
        </dl>
      </div>
      <div className="space-y-4 text-sm">
        <section>
          <h3 className="mb-1 font-semibold">Description</h3>
          <p className="leading-relaxed">{product.description}</p>
          {product.descriptionHi && <p lang="hi" className="mt-2 leading-relaxed text-muted-foreground">{product.descriptionHi}</p>}
        </section>
        {product.story && (
          <section className="rounded-xl bg-accent/60 p-3">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="font-semibold">🎙️ Artisan&apos;s story</h3>
              {tts.supported && (
                <Button size="sm" variant="ghost" onClick={() => (tts.speaking ? tts.stop() : tts.speak(product.story, tts.voices[0]?.voiceURI))}>
                  <Volume2 /> {tts.speaking ? "Stop" : "Listen"}
                </Button>
              )}
            </div>
            <p lang={hindi ? "hi" : undefined} className="leading-relaxed">{product.story}</p>
          </section>
        )}
        {product.pricing && (
          <section>
            <h3 className="mb-1 font-semibold">Fair price breakdown</h3>
            <p className="text-muted-foreground">
              {product.pricing.hours} h × {formatPrice(product.pricing.hourlyRate)} + {formatPrice(product.pricing.materialCost)} materials +{" "}
              {formatPrice(product.pricing.otherCost)} other, with a {product.pricing.margin}% margin.
            </p>
          </section>
        )}
        {product.materials.length > 0 && (
          <section>
            <h3 className="mb-1 font-semibold">Materials</h3>
            <p className="capitalize">{product.materials.join(", ")}</p>
          </section>
        )}
        {product.tags.length > 0 && (
          <section className="flex flex-wrap gap-1.5">
            {product.tags.map((t) => (
              <span key={t} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">#{t.replace(/\s+/g, "")}</span>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Landmark,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useSpeechRecognition, type VoiceLang } from "@/hooks/use-speech-recognition";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import {
  categoriesFor,
  monthName,
  rupees,
  summarise,
  todayISO,
  type EntryType,
  type KhataDraft,
  type KhataEntry,
} from "@/lib/khata";
import { cn } from "@/lib/utils";
import { KhataChart } from "./KhataChart";

export type SaleProduct = { id: string; name: string; price: number; stock: number };

type Form = {
  type: EntryType;
  amount: string;
  quantity: string;
  category: string;
  note: string;
  date: string;
  productId: string;
};

const emptyForm = (type: EntryType = "sale"): Form => ({
  type,
  amount: "",
  quantity: "",
  category: categoriesFor(type)[0],
  note: "",
  date: todayISO(),
  productId: "",
});

const EXAMPLES: Record<VoiceLang, string> = {
  "hi-IN": "जैसे: “आज दो फूलदान 1500 रुपये में बेचे” या “मिट्टी पर 400 खर्च किए”",
  "en-IN": "For example: “Sold 2 vases for 1500 today” or “Spent 400 on clay”",
};

function toCsv(entries: KhataEntry[]) {
  const cell = (v: string | number | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = entries.map((e) =>
    [e.date, e.type, e.amount, e.quantity ?? "", e.category, e.productName ?? "", e.note].map(cell).join(","),
  );
  return ["Date,Type,Amount (INR),Quantity,Category,Product,Note", ...rows].join("\n");
}

export function KhataView({ entries, products }: { entries: KhataEntry[]; products: SaleProduct[] }) {
  const router = useRouter();
  const summary = useMemo(() => summarise(entries), [entries]);
  const [form, setForm] = useState<Form>(() => emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [filter, setFilter] = useState<"all" | EntryType>("all");
  const [deleting, setDeleting] = useState<string | null>(null);

  const [lang, setLang] = useState<VoiceLang>("hi-IN");
  const [spoken, setSpoken] = useState("");
  const [reading, setReading] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognition = useSpeechRecognition({ lang, onFinal: (t) => setSpoken(t) });

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const product = products.find((p) => p.id === form.productId);

  function chooseType(type: EntryType) {
    setForm((f) => ({ ...emptyForm(type), date: f.date }));
    setFormError("");
  }

  function chooseProduct(id: string) {
    const p = products.find((x) => x.id === id);
    const quantity = Number(form.quantity) || 1;
    set({ productId: id, ...(p ? { amount: String(p.price * quantity), quantity: String(quantity), category: "marketplace" } : {}) });
  }

  async function readSpoken() {
    if (!spoken.trim()) return;
    setReading(true);
    setVoiceError("");
    try {
      const { draft, source } = await postJson<{ draft: KhataDraft; source: "ai" | "rules" }>("/api/khata/parse", {
        text: spoken,
      });
      setForm((f) => ({
        ...emptyForm(draft.type),
        date: f.date,
        amount: String(draft.amount),
        quantity: draft.quantity ? String(draft.quantity) : "",
        category: draft.category,
        note: draft.note,
      }));
      toast({
        title: "Entry ready to check",
        description:
          source === "ai" ? "Check the details below, then save." : "Read without AI. Please check the amount and type below.",
        variant: "success",
      });
    } catch (e) {
      setVoiceError(e instanceof Error ? e.message : "Couldn't read that. Please fill the form instead.");
    } finally {
      setReading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    const body = {
      type: form.type,
      amount: Number(form.amount),
      quantity: form.quantity ? Number(form.quantity) : undefined,
      category: form.category,
      note: form.note,
      date: form.date,
    };
    try {
      if (form.type === "sale" && form.productId) {
        const res = await postJson<{ stock: number }>(`/api/products/${form.productId}/sale`, body);
        toast({ title: "Sale recorded", description: `${product?.name}: ${res.stock} left in stock.`, variant: "success" });
      } else {
        await postJson("/api/khata", body);
        toast({ title: form.type === "sale" ? "Sale added" : "Expense added", variant: "success" });
      }
      setForm(emptyForm(form.type));
      setSpoken("");
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/khata/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Could not delete.");
      router.refresh();
    } catch (err) {
      toast({ title: "Delete failed", description: err instanceof Error ? err.message : undefined, variant: "error" });
    } finally {
      setDeleting(null);
    }
  }

  function exportCsv() {
    const blob = new Blob(["\uFEFF" + toCsv(entries)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: `khata-${todayISO()}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const shown = entries.filter((e) => filter === "all" || e.type === filter);
  const month = monthName();
  const stats = [
    { label: `Sales in ${month}`, value: rupees(summary.sales), note: `${summary.salesCount} sales`, icon: ArrowUpRight },
    { label: `Expenses in ${month}`, value: rupees(summary.expenses), note: "materials, travel, fees", icon: ArrowDownRight },
    {
      label: "Profit this month",
      value: rupees(summary.profit),
      note: summary.sales ? `${Math.round((summary.profit / summary.sales) * 100)}% of sales` : "no sales yet",
      icon: TrendingUp,
    },
    {
      label: "Top seller",
      value: summary.topProduct ? rupees(summary.topProduct.amount) : "—",
      note: summary.topProduct?.name ?? "record a product sale",
      icon: Sparkles,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Digital Khata</p>
          <h1 className="font-headline text-3xl sm:text-4xl">
            Your business, <em className="text-primary">in one ledger.</em>
          </h1>
          <p className="mt-1 max-w-xl text-muted-foreground">
            Note every sale and expense by voice, in Hindi or English, and see your real profit each month.
          </p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={!entries.length}>
          <Download /> Download CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              {s.label}
              <s.icon className="size-4 text-primary" />
            </div>
            <p className="mt-1 truncate font-headline text-2xl font-semibold sm:text-3xl">{s.value}</p>
            <p className="truncate text-xs text-muted-foreground">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* Add entry */}
        <div className="space-y-4 rounded-3xl border bg-card p-4 sm:p-6">
          <div className="rounded-2xl bg-accent p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-medium text-accent-foreground">
                <Mic className="size-4" /> Bol ke likhiye: say it, we fill it in
              </p>
              <div className="flex gap-1 rounded-lg bg-background/70 p-0.5 text-xs">
                {(["hi-IN", "en-IN"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={cn("rounded-md px-2 py-1", lang === l && "bg-primary text-primary-foreground")}
                  >
                    {l === "hi-IN" ? "हिंदी" : "English"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              {recognition.supported && (
                <Button
                  type="button"
                  size="icon"
                  variant={recognition.listening ? "default" : "outline"}
                  onClick={recognition.listening ? recognition.stop : recognition.start}
                  aria-label={recognition.listening ? "Stop listening" : "Speak your entry"}
                  className={cn("shrink-0", recognition.listening && "animate-pulse")}
                >
                  {recognition.listening ? <MicOff /> : <Mic />}
                </Button>
              )}
              <Input
                value={recognition.listening && recognition.interim ? recognition.interim : spoken}
                onChange={(e) => setSpoken(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), readSpoken())}
                placeholder={lang === "hi-IN" ? "बोलिए या लिखिए…" : "Speak or type…"}
                lang={lang}
                aria-label="Describe a sale or expense"
              />
              <Button type="button" onClick={readSpoken} disabled={reading || !spoken.trim()} className="shrink-0">
                {reading ? <Loader2 className="animate-spin" /> : <Sparkles />} Fill
              </Button>
            </div>
            <p className="mt-2 text-xs text-accent-foreground/80" lang={lang}>
              {EXAMPLES[lang]}
            </p>
            {recognition.error && <p className="mt-2 text-sm text-red-700 dark:text-red-300">{recognition.error}</p>}
            <div className="mt-2">
              <InlineError message={voiceError} />
            </div>
          </div>

          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1" role="radiogroup" aria-label="Entry type">
              {(["sale", "expense"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={form.type === t}
                  onClick={() => chooseType(t)}
                  className={cn(
                    "rounded-lg py-2 text-sm font-medium transition-colors",
                    form.type === t ? "bg-background shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t === "sale" ? "Sale (money in)" : "Expense (money out)"}
                </button>
              ))}
            </div>

            {form.type === "sale" && products.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="k-product">Product (optional, lowers its stock)</Label>
                <NativeSelect id="k-product" value={form.productId} onChange={(e) => chooseProduct(e.target.value)}>
                  <option value="">Not one of my listed products</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.stock < 1}>
                      {p.name} ({rupees(p.price)}, {p.stock} in stock)
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="k-amount">
                  Total amount (₹) <span className="text-primary">*</span>
                </Label>
                <Input
                  id="k-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  required
                  value={form.amount}
                  onChange={(e) => set({ amount: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-qty">Quantity</Label>
                <Input
                  id="k-qty"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={form.quantity}
                  onChange={(e) => {
                    const q = e.target.value;
                    set({ quantity: q, ...(product && Number(q) > 0 ? { amount: String(product.price * Number(q)) } : {}) });
                  }}
                  placeholder="optional"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-cat">Category</Label>
                <NativeSelect id="k-cat" value={form.category} onChange={(e) => set({ category: e.target.value })}>
                  {categoriesFor(form.type).map((c) => (
                    <option key={c} value={c}>
                      {c[0].toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-date">Date</Label>
                <Input id="k-date" type="date" max={todayISO()} value={form.date} onChange={(e) => set({ date: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="k-note">Note</Label>
              <Input
                id="k-note"
                value={form.note}
                onChange={(e) => set({ note: e.target.value })}
                placeholder={form.type === "sale" ? "Who bought it, where" : "What you bought"}
              />
            </div>
            <InlineError message={formError} />
            <Button type="submit" disabled={saving} className="w-full">
              {saving ? <Loader2 className="animate-spin" /> : <Plus />}
              {form.type === "sale" ? "Add sale" : "Add expense"}
            </Button>
          </form>
        </div>

        {/* Chart + loan nudge */}
        <div className="space-y-6">
          <div className="rounded-3xl border bg-card p-4 sm:p-6">
            <h2 className="mb-1 font-headline text-xl font-semibold">Last six months</h2>
            <p className="mb-4 text-sm text-muted-foreground">Hover a month to see its profit.</p>
            <KhataChart months={summary.months} />
          </div>
          <Link
            href="/yojana-mitra"
            className="flex items-start gap-3 rounded-3xl border bg-secondary/60 p-4 transition-colors hover:bg-secondary sm:p-5"
          >
            <Landmark className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              <span className="block font-medium">Planning to apply for a loan?</span>
              <span className="text-sm text-muted-foreground">
                Banks ask how much your business earns. Download this khata as proof, and find schemes like PM Vishwakarma and
                MUDRA in Yojana Mitra.
              </span>
            </span>
          </Link>
        </div>
      </div>

      {/* Ledger */}
      <div className="rounded-3xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-headline text-xl font-semibold">
            <Wallet className="size-5 text-primary" /> Entries
          </h2>
          <div className="flex gap-1 rounded-xl bg-secondary p-1 text-sm">
            {(["all", "sale", "expense"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={cn("rounded-lg px-3 py-1.5", filter === f ? "bg-background shadow-xs" : "text-muted-foreground")}
              >
                {f === "all" ? "All" : f === "sale" ? "Sales" : "Expenses"}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">No entries yet. Add your first sale or expense above.</p>
        ) : (
          <ul className="divide-y">
            {shown.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    e.type === "sale" ? "bg-primary/10 text-primary" : "bg-secondary text-foreground",
                  )}
                  aria-hidden
                >
                  {e.type === "sale" ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {e.productName || e.note || (e.type === "sale" ? "Sale" : "Expense")}
                    {e.quantity ? <span className="text-muted-foreground"> × {e.quantity}</span> : null}
                  </p>
                  <div className="truncate text-xs text-muted-foreground">
                    {new Date(`${e.date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} ·{" "}
                    <Badge variant="outline" className="px-1.5 py-0 text-[11px] font-normal capitalize">
                      {e.category}
                    </Badge>
                    {e.productName && e.note ? ` · ${e.note}` : ""}
                  </div>
                </div>
                <p className={cn("shrink-0 font-semibold tabular-nums", e.type === "expense" && "text-muted-foreground")}>
                  <span className="sr-only">{e.type === "sale" ? "Money in" : "Money out"} </span>
                  {e.type === "sale" ? "+" : "−"}
                  {rupees(e.amount)}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(e.id)}
                  disabled={deleting === e.id}
                  aria-label="Delete entry"
                  className="shrink-0 text-muted-foreground"
                >
                  {deleting === e.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

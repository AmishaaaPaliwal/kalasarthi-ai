"use client";

import { useState } from "react";
import { Info, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { InlineError } from "@/components/ui/inline-error";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import { CATEGORIES, type GeneratedCopy } from "@/lib/types";
import { cn } from "@/lib/utils";

export type DetailsForm = {
  name: string;
  category: string;
  price: string;
  stock: string;
  description: string;
  descriptionHi: string;
  materials: string;
  tags: string;
};

type Props = {
  form: DetailsForm;
  onChange: (form: DetailsForm) => void;
  imageUrl: string;
  story: string;
  craft: string;
  region: string;
  artisanName: string;
  priceFromEngine: boolean;
};

const splitList = (s: string) => s.split(",").map((t) => t.trim()).filter(Boolean);
const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:text-sm";

export function DetailsStep({ form, onChange, imageUrl, story, craft, region, artisanName, priceFromEngine }: Props) {
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [aiFields, setAiFields] = useState<Set<keyof DetailsForm>>(new Set());

  const set = (key: keyof DetailsForm, value: string) => {
    onChange({ ...form, [key]: value });
    setAiFields((s) => {
      const next = new Set(s);
      next.delete(key);
      return next;
    });
  };

  async function generate() {
    setGenerating(true);
    setGenerateError("");
    try {
      const copy = await postJson<GeneratedCopy>("/api/describe", { imageUrl, story, craft, region, artisanName });
      onChange({
        ...form,
        name: copy.name || form.name,
        category: copy.category,
        description: copy.description,
        descriptionHi: copy.descriptionHi,
        materials: copy.materials.join(", "),
        tags: copy.tags.join(", "),
      });
      setAiFields(new Set(["name", "category", "description", "descriptionHi", "materials", "tags"]));
      toast({ title: "Details generated", description: "Review and edit anything before you create the product.", variant: "success" });
    } catch (e) {
      const message = e instanceof Error ? e.message : "AI generation failed. Please try again.";
      setGenerateError(message);
      toast({ title: "AI generation failed", description: message, variant: "error" });
    } finally {
      setGenerating(false);
    }
  }

  const label = (key: keyof DetailsForm, text: string, required = false) => (
    <div className="flex flex-wrap items-center gap-2">
      <Label htmlFor={`d-${key}`}>
        {text} {required && <span className="text-primary">*</span>}
      </Label>
      {aiFields.has(key) && (
        <Badge variant="outline" className="border-accent bg-accent text-xs text-accent-foreground">
          ✨ AI generated
        </Badge>
      )}
    </div>
  );
  const aiClass = (key: keyof DetailsForm) => (aiFields.has(key) ? "border-success/40 bg-accent/40" : "");

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="font-headline text-2xl font-semibold sm:text-3xl">Product details</h2>
        <p className="mt-1 text-muted-foreground">AI fills in the details from your photo and story. You can edit everything.</p>
        <Button type="button" onClick={generate} disabled={generating || !imageUrl} size="lg" className="mt-4 rounded-xl">
          {generating ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {generating ? "AI is analysing your product…" : "Generate product details with AI"}
        </Button>
        <div className="mx-auto mt-3 max-w-lg text-left">
          <InlineError message={generateError} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-3">
          <Label>Product image</Label>
          <div className="aspect-square overflow-hidden rounded-2xl border bg-secondary/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {imageUrl && <img src={imageUrl} alt="Your product" className="h-full w-full object-contain" />}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            {label("name", "Product name", true)}
            <Input id="d-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Hand-carved Ganesh Murti" className={aiClass("name")} />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="d-price">
                Price (₹) <span className="text-primary">*</span>
              </Label>
              {priceFromEngine && <span className="text-xs text-success">✓ From fair price engine</span>}
            </div>
            <Input
              id="d-price"
              type="number"
              min={1}
              inputMode="numeric"
              value={form.price}
              onChange={(e) => onChange({ ...form, price: e.target.value })}
              className={priceFromEngine ? "border-success/40 bg-accent/40" : ""}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="d-stock">Quantity in stock</Label>
            <Input id="d-stock" type="number" min={0} inputMode="numeric" value={form.stock} onChange={(e) => onChange({ ...form, stock: e.target.value })} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            {label("category", "Category")}
            <select id="d-category" value={form.category} onChange={(e) => set("category", e.target.value)} className={cn(selectClass, aiClass("category"))}>
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            {label("description", "Description", true)}
            <Textarea id="d-description" rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} className={aiClass("description")} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            {label("descriptionHi", "विवरण (Hindi description)")}
            <Textarea id="d-descriptionHi" lang="hi" rows={3} value={form.descriptionHi} onChange={(e) => set("descriptionHi", e.target.value)} className={aiClass("descriptionHi")} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            {label("materials", "Materials (comma separated)")}
            <Input id="d-materials" value={form.materials} onChange={(e) => set("materials", e.target.value)} placeholder="e.g. sheesham wood, natural lacquer" className={aiClass("materials")} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            {label("tags", `Tags (${splitList(form.tags).length})`)}
            <Input id="d-tags" value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="e.g. handmade, gift, home decor" className={aiClass("tags")} />
            {splitList(form.tags).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {splitList(form.tags).map((t) => (
                  <span key={t} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                    #{t.replace(/\s+/g, "")}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {aiFields.size > 0 && (
        <div className="flex gap-3 rounded-2xl bg-accent p-4 text-sm text-accent-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-medium">AI-generated information.</span> The form was filled in from your photo and story.
            Edit any field so it reflects your product exactly.
          </p>
        </div>
      )}
    </div>
  );
}

export { splitList };

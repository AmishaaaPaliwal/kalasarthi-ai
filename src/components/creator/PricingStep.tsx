"use client";

import { useState } from "react";
import { Calculator, Check, Clock, Package, Pencil, Percent, Truck, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/format";
import { fairPrice, type Pricing } from "@/lib/types";

export type PricingForm = Record<keyof Pricing, string>;

const fields: { key: keyof Pricing; label: string; hint: string; placeholder: string; icon: typeof Clock }[] = [
  { key: "hours", label: "Time spent (hours)", hint: "Total hours you spent making this product", placeholder: "e.g. 10", icon: Clock },
  { key: "hourlyRate", label: "Your hourly rate (₹)", hint: "What an hour of your skilled work is worth", placeholder: "e.g. 130", icon: Wallet },
  { key: "materialCost", label: "Material costs (₹)", hint: "Wood, cloth, thread, dyes, clay…", placeholder: "e.g. 500", icon: Package },
  { key: "otherCost", label: "Other costs (₹)", hint: "Tools, transport, packaging", placeholder: "e.g. 100", icon: Truck },
  { key: "margin", label: "Desired profit margin (%)", hint: "How much profit you want on top of costs", placeholder: "e.g. 20", icon: Percent },
];

export function toPricing(form: PricingForm): Pricing | null {
  const values = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Number(v)])) as Pricing;
  const ok = Object.entries(form).every(([, v]) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0);
  return ok && values.hours > 0 ? values : null;
}

type Props = {
  form: PricingForm;
  onChange: (form: PricingForm) => void;
  approvedPrice: number | null;
  onApprove: (price: number | null) => void;
};

export function PricingStep({ form, onChange, approvedPrice, onApprove }: Props) {
  const pricing = toPricing(form);
  const [shown, setShown] = useState(approvedPrice !== null);
  const result = pricing ? fairPrice(pricing) : null;

  function calculate() {
    if (!result) return;
    setShown(true);
    onApprove(null);
    toast({ title: "Fair price calculated", description: `Your product should be priced at ${formatPrice(result.price)}.` });
  }

  const tips = result && pricing
    ? [
        `Your fair price is ${formatPrice(result.price)}, based on ${pricing.hours} hours of work and ${formatPrice(pricing.materialCost)} in materials.`,
        `You earn ${formatPrice(result.labour)} for your time plus ${formatPrice(result.profit)} profit on this piece.`,
        pricing.margin < 20
          ? "Consider a profit margin of at least 20% so your business can grow and absorb unexpected costs."
          : "Your margin leaves room for discounts at fairs or for wholesale buyers.",
        "Mention the hours and skill that went into this piece in your description. Buyers pay more when they see the effort.",
        "Consider offering a smaller or simpler version at a lower price point to reach more buyers.",
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="font-headline text-2xl font-semibold sm:text-3xl">Fair price engine</h2>
        <p className="mt-1 text-muted-foreground">Tell us about your time and costs, and we&apos;ll work out a price that pays you fairly.</p>
      </div>

      <div className="mx-auto max-w-3xl space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-headline text-xl">🛠️ Your craftsmanship input</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map(({ key, label, hint, placeholder, icon: Icon }) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`pricing-${key}`} className="flex items-center gap-1.5">
                <Icon className="size-4 text-primary" /> {label}
              </Label>
              <Input
                id={`pricing-${key}`}
                type="number"
                inputMode="decimal"
                min={0}
                value={form[key]}
                placeholder={placeholder}
                onChange={(e) => {
                  onChange({ ...form, [key]: e.target.value });
                  onApprove(null);
                }}
              />
              <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
          ))}
        </div>
        <Button type="button" onClick={calculate} disabled={!pricing} size="lg" className="w-full rounded-xl">
          <Calculator /> Calculate fair price
        </Button>
      </div>

      {shown && result && pricing && (
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-accent p-5">
              <p className="text-sm text-accent-foreground/80">Fair price</p>
              <p className="font-headline text-3xl font-semibold text-accent-foreground">{formatPrice(result.price)}</p>
              <p className="text-xs text-accent-foreground/70">Based on your actual costs</p>
            </div>
            <div className="rounded-2xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">Your profit</p>
              <p className="font-headline text-3xl font-semibold text-primary">{formatPrice(result.profit)}</p>
              <p className="text-xs text-muted-foreground">{pricing.margin}% margin</p>
            </div>
            <div className="rounded-2xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">Total cost</p>
              <p className="font-headline text-3xl font-semibold">{formatPrice(result.cost)}</p>
              <p className="text-xs text-muted-foreground">Labour {formatPrice(result.labour)} + materials and other</p>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 sm:p-6">
            <h3 className="mb-3 font-headline text-xl">🎯 Pricing recommendations</h3>
            <ol className="space-y-2.5">
              {tips.map((tip, i) => (
                <li key={tip} className="flex gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{tip}</span>
                </li>
              ))}
            </ol>
          </div>

          {approvedPrice === result.price ? (
            <p className="flex items-center justify-center gap-2 rounded-xl bg-accent p-3 text-sm font-medium text-accent-foreground">
              <Check className="size-4" /> {formatPrice(result.price)} will be used for your product.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={() => document.getElementById("pricing-hours")?.focus()}>
                <Pencil /> Edit costs
              </Button>
              <Button
                type="button"
                className="bg-success hover:bg-success/90"
                onClick={() => {
                  onApprove(result.price);
                  toast({ title: "Price approved", description: `${formatPrice(result.price)} will be used for your product.`, variant: "success" });
                }}
              >
                <Check /> Approve price
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

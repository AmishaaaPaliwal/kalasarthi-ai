"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { DEFAULT_HOURLY_RATE } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DetailsStep, splitList, type DetailsForm } from "./DetailsStep";
import { ImageStep } from "./ImageStep";
import { PricingStep, toPricing, type PricingForm } from "./PricingStep";
import { StoryStep, type StoryState } from "./StoryStep";

const STEPS = [
  { title: "Upload Image", short: "Image", icon: "📸" },
  { title: "Record Story", short: "Story", icon: "🎙️" },
  { title: "Fair Pricing", short: "Price", icon: "💰" },
  { title: "Product Details", short: "Details", icon: "📝" },
] as const;

export function ProductCreator() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);

  // Step 1
  const [original, setOriginal] = useState("");
  const [enhanced, setEnhanced] = useState("");
  const [useEnhanced, setUseEnhanced] = useState(true);
  const imageUrl = enhanced && useEnhanced ? enhanced : original;

  // Step 2
  const [story, setStory] = useState<StoryState>({
    original: "",
    enhanced: "",
    final: "",
    language: "hi-IN",
    artisanName: "",
    craft: "",
    region: "",
  });
  const finalStory = story.final || story.original;

  // Step 3
  const [pricingForm, setPricingForm] = useState<PricingForm>({
    hours: "",
    hourlyRate: String(DEFAULT_HOURLY_RATE),
    materialCost: "",
    otherCost: "",
    margin: "20",
  });
  const [approvedPrice, setApprovedPrice] = useState<number | null>(null);

  // Step 4
  const [details, setDetails] = useState<DetailsForm>({
    name: "",
    category: "",
    price: "",
    stock: "1",
    description: "",
    descriptionHi: "",
    materials: "",
    tags: "",
  });
  const [saving, setSaving] = useState<"" | "draft" | "published">("");

  const canProceed = [
    Boolean(imageUrl),
    Boolean(finalStory.trim() && story.artisanName.trim()),
    true, // pricing is optional: the artisan can also set a price by hand
    Boolean(details.name.trim() && details.description.trim() && Number(details.price) > 0),
  ][step];

  function go(next: number) {
    if (next === 3 && approvedPrice !== null) setDetails((d) => ({ ...d, price: String(approvedPrice) }));
    setStep(next);
    setVisited((v) => Math.max(v, next));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function create(status: "draft" | "published") {
    setSaving(status);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: details.name,
          category: details.category,
          price: Number(details.price),
          stock: Number(details.stock || 0),
          status,
          description: details.description,
          descriptionHi: details.descriptionHi,
          materials: splitList(details.materials),
          tags: splitList(details.tags),
          story: finalStory,
          storyLanguage: story.language,
          artisanName: story.artisanName,
          craft: story.craft,
          region: story.region,
          imageUrl,
          pricing: approvedPrice !== null ? toPricing(pricingForm) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({
        title: status === "published" ? "Product published" : "Draft saved",
        description: status === "published" ? "It's now live in the marketplace." : "Publish it from your inventory when you're ready.",
        variant: "success",
      });
      router.push(`/inventory?tab=${status}&open=${data.id}`);
    } catch (e) {
      toast({ title: "Could not create the product", description: e instanceof Error ? e.message : undefined, variant: "error" });
      setSaving("");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Product creator</p>
        <h1 className="font-headline text-3xl leading-tight sm:text-4xl">
          From your hands <em className="text-primary">to every buyer.</em>
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Add a photo, tell your story by voice, set a fair price, and let AI write a listing in English and Hindi.
        </p>
      </div>

      <div className="rounded-3xl border bg-card p-4 shadow-sm sm:p-8">
        {/* Step indicator */}
        <ol className="mb-8 flex items-center justify-center gap-1 overflow-x-auto pb-1 sm:gap-2">
          {STEPS.map((s, i) => {
            const done = i < step || (i <= visited && i !== step && i < visited);
            const current = i === step;
            return (
              <li key={s.title} className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => i <= visited && go(i)}
                  disabled={i > visited}
                  className="flex flex-col items-center gap-1.5 disabled:cursor-default"
                  aria-current={current ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "flex size-10 items-center justify-center rounded-full border-2 text-base transition-all sm:size-12",
                      done && "border-success bg-success text-white",
                      current && "border-primary bg-primary text-white shadow-lg shadow-primary/30",
                      !done && !current && "border-border bg-secondary text-muted-foreground",
                    )}
                  >
                    {done ? "✓" : s.icon}
                  </span>
                  <span className={cn("text-xs font-medium sm:text-sm", current ? "text-primary" : done ? "text-success" : "text-muted-foreground")}>
                    <span className="sm:hidden">{s.short}</span>
                    <span className="hidden sm:inline">{s.title}</span>
                  </span>
                </button>
                {i < STEPS.length - 1 && <span className={cn("mx-2 mb-6 h-0.5 w-6 sm:w-14", i < step ? "bg-success" : "bg-border")} />}
              </li>
            );
          })}
        </ol>

        <div className="min-h-[420px]">
          {step === 0 && (
            <ImageStep
              original={original}
              enhanced={enhanced}
              useEnhanced={useEnhanced}
              onOriginal={(url) => {
                setOriginal(url);
                setEnhanced("");
              }}
              onEnhanced={(url) => {
                setEnhanced(url);
                setUseEnhanced(true);
              }}
              onChoose={(v) => {
                setUseEnhanced(v);
                toast({ title: v ? "Using enhanced image" : "Using original image" });
              }}
            />
          )}
          {step === 1 && <StoryStep value={story} onChange={setStory} />}
          {step === 2 && (
            <PricingStep form={pricingForm} onChange={setPricingForm} approvedPrice={approvedPrice} onApprove={setApprovedPrice} />
          )}
          {step === 3 && (
            <DetailsStep
              form={details}
              onChange={setDetails}
              imageUrl={imageUrl}
              story={finalStory}
              craft={story.craft}
              region={story.region}
              artisanName={story.artisanName}
              priceFromEngine={approvedPrice !== null && Number(details.price) === approvedPrice}
            />
          )}
        </div>

        <div className="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t pt-6 sm:flex-row sm:items-center">
          <Button type="button" variant="outline" onClick={() => go(step - 1)} disabled={step === 0}>
            ← Previous
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Step {step + 1} of {STEPS.length}
            {step === 1 && !story.artisanName.trim() && finalStory && " · add your name to continue"}
          </p>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={() => go(step + 1)} disabled={!canProceed}>
              {step === 2 && approvedPrice === null ? "Skip, set price later →" : "Next →"}
            </Button>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={() => create("draft")} disabled={!canProceed || saving !== ""}>
                {saving === "draft" && <Loader2 className="animate-spin" />}
                Save as draft
              </Button>
              <Button
                type="button"
                className="bg-success hover:bg-success/90"
                onClick={() => create("published")}
                disabled={!canProceed || saving !== ""}
              >
                {saving === "published" ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Create &amp; publish
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

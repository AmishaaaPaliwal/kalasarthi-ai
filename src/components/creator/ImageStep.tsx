"use client";

import { useState } from "react";
import { Camera, ImageIcon, Loader2, Sparkles, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import { compressDataUrl, compressImage } from "@/lib/client-image";

type Props = {
  original: string;
  enhanced: string;
  useEnhanced: boolean;
  onOriginal: (url: string) => void;
  onEnhanced: (url: string) => void;
  onChoose: (useEnhanced: boolean) => void;
};

export function ImageStep({ original, enhanced, useEnhanced, onOriginal, onEnhanced, onChoose }: Props) {
  const [processing, setProcessing] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [split, setSplit] = useState(50);
  const [enhanceError, setEnhanceError] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setProcessing(true);
    try {
      onOriginal(await compressImage(file));
    } catch {
      toast({ title: "Couldn't read that photo", description: "Please try a JPEG or PNG.", variant: "error" });
    } finally {
      setProcessing(false);
    }
  }

  async function enhance() {
    setEnhancing(true);
    setEnhanceError("");
    try {
      const data = await postJson<{ imageUrl: string }>("/api/enhance-image", { imageUrl: original });
      onEnhanced(await compressDataUrl(data.imageUrl));
      setSplit(50);
      toast({
        title: "Image enhanced with Gemini AI",
        description: "Lighting and background improved, product details kept. Drag the slider to compare.",
        variant: "success",
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Enhancement failed. Please try again.";
      setEnhanceError(message);
      toast({ title: "Enhancement failed", description: message, variant: "error" });
    } finally {
      setEnhancing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="font-headline text-2xl font-semibold sm:text-3xl">Upload your product photo</h2>
        <p className="mt-1 text-muted-foreground">Take a photo or pick one from your gallery. AI can make it look studio-ready.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-secondary/60">
          {processing || enhancing ? (
            <div className="text-center text-muted-foreground">
              <Loader2 className="mx-auto mb-2 size-8 animate-spin text-primary" />
              <p className="text-sm">{enhancing ? "Gemini is enhancing your photo…" : "Processing image…"}</p>
            </div>
          ) : !original ? (
            <div className="p-4 text-center text-muted-foreground">
              <ImageIcon className="mx-auto mb-2 size-10" />
              <p className="text-sm">Your photo will appear here</p>
            </div>
          ) : enhanced ? (
            <div className="relative h-full w-full select-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={original} alt="Original photo" className="absolute inset-0 h-full w-full object-contain" />
              <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={enhanced} alt="Enhanced photo" className="h-full w-full object-contain" />
              </div>
              <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg" style={{ left: `${split}%` }}>
                <div className="absolute top-1/2 left-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary shadow-lg" />
              </div>
              <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">Original</span>
              <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-xs text-white">Enhanced</span>
              <input
                type="range"
                min={0}
                max={100}
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
                aria-label="Compare original and enhanced photo"
                className="absolute inset-x-6 bottom-4 accent-[hsl(var(--primary))]"
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={original} alt="Your product" className="h-full w-full object-contain" />
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="outline" className="h-20 flex-col gap-1 rounded-xl">
              <label className="cursor-pointer">
                <Upload />
                Gallery
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
            </Button>
            <Button asChild variant="outline" className="h-20 flex-col gap-1 rounded-xl">
              <label className="cursor-pointer">
                <Camera />
                Camera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
            </Button>
          </div>

          {original && !enhanced && (
            <Button onClick={enhance} disabled={enhancing} size="lg" className="rounded-xl">
              {enhancing ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {enhancing ? "Enhancing…" : "Enhance with AI"}
            </Button>
          )}
          {original && !enhanced && <InlineError message={enhanceError} />}

          {enhanced && (
            <div className="grid grid-cols-2 gap-3">
              <Button variant={useEnhanced ? "outline" : "default"} onClick={() => onChoose(false)} className="rounded-xl">
                Use original
              </Button>
              <Button variant={useEnhanced ? "default" : "outline"} onClick={() => onChoose(true)} className="rounded-xl">
                Use enhanced
              </Button>
            </div>
          )}

          {original && (
            <Button
              variant="ghost"
              onClick={() => {
                onOriginal("");
                onEnhanced("");
              }}
              className="text-muted-foreground"
            >
              <X /> Remove photo
            </Button>
          )}

          <div className="mt-auto rounded-xl bg-accent p-4 text-sm text-accent-foreground">
            <p className="font-medium">Tip for a great photo</p>
            <p className="mt-1 opacity-80">Use daylight, a plain background, and fill the frame with your product.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

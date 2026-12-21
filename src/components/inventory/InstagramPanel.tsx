"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Download, ExternalLink, Loader2, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import { defaultCaption } from "@/lib/instagram-caption";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

function Instagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className={cn("size-4", className)} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

async function imageBlob(product: Product): Promise<Blob> {
  const res = await fetch(product.imageUrl);
  if (!res.ok) throw new Error("Couldn't load the photo.");
  return res.blob();
}

/**
 * Instagram for one product: write the caption (by hand or with AI), then post straight to the
 * connected account, or use the share kit (copy caption, download photo, phone share sheet).
 */
export function InstagramPanel({
  product,
  connected,
  onPosted,
}: {
  product: Product;
  connected: boolean;
  onPosted: (product: Product) => void;
}) {
  const [caption, setCaption] = useState(() => defaultCaption(product));
  const [language, setLanguage] = useState<"en" | "hi" | "both">("en");
  const [writing, setWriting] = useState(false);
  const [posting, setPosting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function writeWithAi() {
    setWriting(true);
    setError("");
    try {
      const { caption } = await postJson<{ caption: string }>("/api/instagram/caption", { productId: product.id, language });
      setCaption(caption);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't write a caption.");
    } finally {
      setWriting(false);
    }
  }

  async function post() {
    setPosting(true);
    setError("");
    try {
      const { product: updated } = await postJson<{ product: Product }>(`/api/products/${product.id}/instagram`, { caption });
      onPosted(updated);
      toast({ title: "Posted to Instagram", description: "Your product is live on your Instagram account.", variant: "success" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't post to Instagram.");
    } finally {
      setPosting(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function download() {
    try {
      const blob = await imageBlob(product);
      const url = URL.createObjectURL(blob);
      const ext = blob.type.split("/")[1] || "jpg";
      Object.assign(document.createElement("a"), { href: url, download: `${product.name.replace(/\W+/g, "-").toLowerCase()}.${ext}` }).click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(product.imageUrl, "_blank", "noopener");
    }
  }

  async function share() {
    setError("");
    try {
      const blob = await imageBlob(product);
      const file = new File([blob], `${product.name}.jpg`, { type: blob.type || "image/jpeg" });
      await navigator.clipboard.writeText(caption).catch(() => {});
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption, title: product.name });
      } else {
        await navigator.share({ text: caption, title: product.name });
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError("Sharing isn't available in this browser. Copy the caption and download the photo instead.");
    }
  }

  const canShare = useSyncExternalStore(
    () => () => {},
    () => "share" in navigator,
    () => false,
  );
  const posted = product.instagram;

  return (
    <section className="space-y-3 rounded-2xl border bg-secondary/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <Instagram className="size-4 text-primary" /> Instagram post
        </h3>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs",
            connected ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground",
          )}
        >
          {connected ? "Account connected" : "Share kit (account not connected)"}
        </span>
      </div>

      {posted && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl bg-background p-3 text-sm">
          <Check className="size-4 text-primary" />
          Posted on {new Date(posted.postedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.
          {posted.permalink && (
            <a href={posted.permalink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline">
              View post <ExternalLink className="size-3" />
            </a>
          )}
        </p>
      )}

      <Textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        rows={7}
        maxLength={2200}
        aria-label="Instagram caption"
        className="bg-background text-sm"
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-0.5 rounded-lg bg-background p-0.5 text-xs" role="radiogroup" aria-label="Caption language">
          {(
            [
              ["en", "English"],
              ["hi", "हिंदी"],
              ["both", "Both"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={language === value}
              onClick={() => setLanguage(value)}
              className={cn("rounded-md px-2 py-1", language === value && "bg-primary text-primary-foreground")}
            >
              {label}
            </button>
          ))}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={writeWithAi} disabled={writing}>
          {writing ? <Loader2 className="animate-spin" /> : <Sparkles />} Write with AI
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">{caption.length}/2200</span>
      </div>

      <InlineError message={error} />

      <div className="flex flex-wrap gap-2">
        {connected && (
          <Button type="button" onClick={post} disabled={posting || !caption.trim() || product.status !== "published"}>
            {posting ? <Loader2 className="animate-spin" /> : <Instagram />}
            {posting ? "Posting…" : posted ? "Post again" : "Post to Instagram"}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy caption"}
        </Button>
        <Button type="button" variant="outline" onClick={download}>
          <Download /> Photo
        </Button>
        {canShare && (
          <Button type="button" variant="outline" onClick={share}>
            <Share2 /> Share to app
          </Button>
        )}
      </div>
      {connected && product.status !== "published" && (
        <p className="text-xs text-muted-foreground">Publish the product first to post it to Instagram.</p>
      )}
    </section>
  );
}

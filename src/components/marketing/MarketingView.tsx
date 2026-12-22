"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Inbox,
  Loader2,
  Megaphone,
  Mic,
  MicOff,
  Pencil,
  Send,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { ProductImage } from "@/components/marketplace/ProductImage";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechRecognition, type VoiceLang } from "@/hooks/use-speech-recognition";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import { REASON_LABELS, type DraftCheck, type PostDraft } from "@/lib/marketing";
import { cn } from "@/lib/utils";

export type InboxDraft = PostDraft & { checks: DraftCheck[] };

const EXAMPLES: Record<VoiceLang, string[]> = {
  "en-IN": ["Diwali sale, 10% off on my blue pottery", "Post about my new silver earrings", "Only 1 necklace left, tell people"],
  "hi-IN": ["ब्लू पॉटरी पर दिवाली सेल, 10% छूट", "मेरे नए चांदी के झुमकों के बारे में पोस्ट", "बस एक हार बचा है, सबको बताओ"],
};

const STATUS_STYLE: Record<PostDraft["status"], { label: string; className: string }> = {
  pending: { label: "Waiting for you", className: "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100" },
  approved: { label: "Approved, ready to share", className: "bg-primary/10 text-primary" },
  posted: { label: "Posted on Instagram", className: "bg-primary text-primary-foreground" },
  declined: { label: "Declined", className: "bg-secondary text-muted-foreground" },
};

const when = (t: number) =>
  new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function MarketingView({ drafts, instagramConnected }: { drafts: InboxDraft[]; instagramConnected: boolean }) {
  const router = useRouter();
  const pending = drafts.filter((d) => d.status === "pending");
  const history = drafts.filter((d) => d.status !== "pending");
  const [tab, setTab] = useState<"inbox" | "history">("inbox");
  // The draft just approved: History opens with it highlighted, so the next step is obvious.
  const [highlight, setHighlight] = useState<string | null>(null);

  const [lang, setLang] = useState<VoiceLang>("en-IN");
  const [captionLang, setCaptionLang] = useState<"en" | "hi" | "both">("both");
  const [request, setRequest] = useState("");
  const [working, setWorking] = useState<"request" | "suggest" | null>(null);
  const [error, setError] = useState("");
  const recognition = useSpeechRecognition({ lang, onFinal: (t) => setRequest(t) });

  async function create(kind: "request" | "suggest", text = request) {
    setWorking(kind);
    setError("");
    try {
      const res = await postJson<{ drafts: PostDraft[]; message?: string }>("/api/marketing/drafts", {
        ...(kind === "suggest" ? { suggest: true } : { request: text }),
        language: captionLang,
      });
      setRequest("");
      setTab("inbox");
      toast({
        title: res.drafts.length ? `${res.drafts.length} draft${res.drafts.length > 1 ? "s" : ""} added to your inbox` : "No suggestions right now",
        description: res.message ?? "Nothing goes out until you approve it.",
        variant: res.drafts.length ? "success" : undefined,
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't write the draft.");
    } finally {
      setWorking(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Marketing assistant</p>
        <h1 className="font-headline text-3xl sm:text-4xl">
          Posts that sell, <em className="text-primary">only when you say yes.</em>
        </h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Tell the assistant what to promote, or let it spot products worth a post. Every draft waits in your inbox: edit,
          approve or decline. Price and stock are checked again just before anything goes out.
        </p>
      </div>

      {/* Ask */}
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3 rounded-3xl border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-headline text-xl font-semibold">
              <Megaphone className="size-5 text-primary" /> What should we promote?
            </h2>
            <div className="flex gap-1 rounded-lg bg-secondary p-0.5 text-xs">
              {(["en-IN", "hi-IN"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={cn("rounded-md px-2 py-1", lang === l && "bg-primary text-primary-foreground")}
                >
                  Speak {l === "hi-IN" ? "हिंदी" : "English"}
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
                aria-label={recognition.listening ? "Stop listening" : "Speak your idea"}
                className={cn("shrink-0", recognition.listening && "animate-pulse")}
              >
                {recognition.listening ? <MicOff /> : <Mic />}
              </Button>
            )}
            <Input
              value={recognition.listening && recognition.interim ? recognition.interim : request}
              onChange={(e) => setRequest(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && request.trim() && create("request")}
              placeholder={lang === "hi-IN" ? "जैसे: ब्लू पॉटरी पर दिवाली सेल" : "e.g. Diwali sale on my blue pottery"}
              lang={lang}
              aria-label="What should we promote?"
            />
            <Button type="button" onClick={() => create("request")} disabled={!!working || !request.trim()} className="shrink-0">
              {working === "request" ? <Loader2 className="animate-spin" /> : <Sparkles />} Draft
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES[lang].map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => create("request", ex)}
                disabled={!!working}
                lang={lang}
                className="rounded-full border bg-background px-3 py-1 text-sm hover:bg-secondary"
              >
                {ex}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            Caption in
            {(
              [
                ["en", "English"],
                ["hi", "हिंदी"],
                ["both", "Both"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setCaptionLang(v)}
                aria-pressed={captionLang === v}
                className={cn(
                  "rounded-full border px-2.5 py-0.5",
                  captionLang === v ? "border-primary bg-primary/10 text-primary" : "bg-background",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {recognition.error && <p className="text-sm text-red-700 dark:text-red-300">{recognition.error}</p>}
          <InlineError message={error} />
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-3xl border bg-accent p-4 text-accent-foreground sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 font-headline text-xl font-semibold">
              <Sparkles className="size-5" /> Let the assistant look
            </h2>
            <p className="mt-1 text-sm opacity-90">
              It checks your shop and khata for new products nobody has seen, pieces that are nearly sold out, and items
              with no sale in 30 days, then drafts a post for each.
            </p>
          </div>
          <Button type="button" onClick={() => create("suggest")} disabled={!!working} className="w-full">
            {working === "suggest" ? <Loader2 className="animate-spin" /> : <Sparkles />} Suggest posts for me
          </Button>
        </div>
      </div>

      {/* Inbox and history */}
      <div className="rounded-3xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl bg-secondary p-1" role="tablist">
            {(
              [
                ["inbox", `Approval inbox (${pending.length})`],
                ["history", `History (${history.length})`],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium",
                  tab === t ? "bg-background shadow-xs" : "text-muted-foreground",
                )}
              >
                {t === "inbox" && <Inbox className="size-4" />} {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            {instagramConnected ? "Approving posts to your Instagram account." : "Instagram not connected: approving gives you a ready-to-share kit."}
          </span>
        </div>

        {tab === "inbox" ? (
          pending.length ? (
            <div className="space-y-4">
              {pending.map((d) => (
                <DraftCard
                  key={d.id}
                  draft={d}
                  instagramConnected={instagramConnected}
                  onApproved={() => {
                    setHighlight(d.id);
                    setTab("history");
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-muted-foreground">
              Your inbox is empty. Ask for a post above, or tap “Suggest posts for me”.
            </p>
          )
        ) : history.length ? (
          <ul className="divide-y">
            {history.map((d) => (
              <HistoryRow key={d.id} draft={d} highlighted={d.id === highlight} />
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-muted-foreground">Nothing approved or declined yet.</p>
        )}
      </div>
    </div>
  );
}

function DraftCard({
  draft,
  instagramConnected,
  onApproved,
}: {
  draft: InboxDraft;
  instagramConnected: boolean;
  onApproved: () => void;
}) {
  const router = useRouter();
  const [caption, setCaption] = useState(draft.caption);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<"approve" | "decline" | "edit" | null>(null);
  const [error, setError] = useState("");
  const [checks, setChecks] = useState(draft.checks);
  const ready = checks.every((c) => c.ok);

  async function act(action: "approve" | "decline" | "edit") {
    setBusy(action);
    setError("");
    try {
      const res = await fetch(`/api/marketing/drafts/${draft.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, caption }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.checks) setChecks(data.checks);
        throw new Error(data.error ?? `Something went wrong (error ${res.status}).`);
      }
      if (action === "edit") setEditing(false);
      if (action === "approve") onApproved();
      toast({
        title:
          action === "approve" ? (data.posted ? "Posted to Instagram" : "Approved, ready to share") : action === "decline" ? "Draft declined" : "Caption saved",
        variant: "success",
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <article className="grid gap-4 rounded-2xl border bg-background/60 p-4 md:grid-cols-[180px_1fr_240px]">
      <div className="space-y-2">
        <div className="aspect-square overflow-hidden rounded-xl bg-secondary">
          <ProductImage src={draft.imageUrl} alt={draft.productName} />
        </div>
        <p className="truncate text-sm font-medium">{draft.productName}</p>
      </div>

      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-headline text-lg font-semibold">{draft.headline}</h3>
          {draft.offerPercent ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{draft.offerPercent}% off</span>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {REASON_LABELS[draft.reason]}
          {draft.request ? `: “${draft.request}”` : ""} · drafted {when(draft.createdAt)}
        </p>
        {editing ? (
          <Textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={9} maxLength={2200} className="text-sm" aria-label="Caption" />
        ) : (
          <p className="max-h-56 overflow-y-auto whitespace-pre-line rounded-xl bg-secondary/50 p-3 text-sm leading-relaxed">{caption}</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="rounded-xl border p-3">
          <p className="mb-2 text-sm font-medium">Checked just now</p>
          <ul className="space-y-1.5 text-xs">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-1.5" title={c.detail}>
                {c.ok ? (
                  <CheckCircle2 className="mt-px size-3.5 shrink-0 text-primary" />
                ) : (
                  <AlertTriangle className="mt-px size-3.5 shrink-0 text-amber-600" />
                )}
                <span>
                  <span className="font-medium">{c.label}.</span> <span className="text-muted-foreground">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <InlineError message={error} />
        <Button onClick={() => act("approve")} disabled={!!busy || !ready} title={ready ? undefined : "Fix the checks above first"}>
          {busy === "approve" ? <Loader2 className="animate-spin" /> : <Send />}
          {instagramConnected ? "Approve and post" : "Approve"}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          {editing ? (
            <Button variant="outline" onClick={() => act("edit")} disabled={!!busy}>
              {busy === "edit" ? <Loader2 className="animate-spin" /> : <Check />} Save
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setEditing(true)} disabled={!!busy}>
              <Pencil /> Edit
            </Button>
          )}
          <Button variant="outline" onClick={() => act("decline")} disabled={!!busy} className="text-red-700 dark:text-red-300">
            {busy === "decline" ? <Loader2 className="animate-spin" /> : <X />} Decline
          </Button>
        </div>
        {!ready && (
          <Link href="/inventory" className="text-center text-xs font-medium text-primary hover:underline">
            Fix it in Inventory
          </Link>
        )}
      </div>
    </article>
  );
}

function HistoryRow({ draft, highlighted }: { draft: PostDraft; highlighted: boolean }) {
  const [copied, setCopied] = useState(false);
  const style = STATUS_STYLE[draft.status];
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlighted]);

  async function copy() {
    await navigator.clipboard.writeText(draft.caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <li
      ref={ref}
      className={cn(
        "flex flex-col gap-3 py-4 sm:flex-row sm:flex-wrap sm:items-center",
        highlighted && "-mx-3 rounded-2xl bg-primary/5 px-3 ring-2 ring-primary",
      )}
    >
      {highlighted && (
        <p className="w-full text-sm font-medium text-primary">
          {draft.status === "posted"
            ? "Approved and posted to Instagram."
            : "Approved. Copy the caption and download the photo, then post it from your phone."}
        </p>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
          <ProductImage src={draft.imageUrl} alt={draft.productName} />
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium">{draft.headline}</p>
          <p className="truncate text-xs text-muted-foreground">
            {draft.productName} · {draft.status === "declined" ? "declined" : "approved"} {when(draft.decidedAt ?? draft.createdAt)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", style.className)}>
          {draft.status === "declined" ? <XCircle className="size-3" /> : <CheckCircle2 className="size-3" />} {style.label}
        </span>
        {draft.instagram?.permalink && (
          <Button asChild size="sm" variant="outline">
            <a href={draft.instagram.permalink} target="_blank" rel="noopener noreferrer">
              View post <ExternalLink />
            </a>
          </Button>
        )}
        {draft.status === "approved" && (
          <>
            <Button size="sm" variant="outline" onClick={copy}>
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Caption"}
            </Button>
            <Button asChild size="sm" variant="outline">
              <a href={draft.imageUrl} download target="_blank" rel="noopener noreferrer">
                <Download /> Photo
              </a>
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  MessageCircleQuestion,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useSpeechRecognition, type VoiceLang } from "@/hooks/use-speech-recognition";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { postJson } from "@/lib/client-api";
import {
  defaultProfile,
  matchSchemes,
  OTHER_CRAFTS,
  SCHEMES_CHECKED,
  VISHWAKARMA_TRADES,
  type Profile,
  type Verdict,
} from "@/lib/schemes";
import { cn } from "@/lib/utils";

const LOAN_OPTIONS = [
  { value: 0, label: "No loan right now" },
  { value: 50000, label: "Up to ₹50,000" },
  { value: 200000, label: "About ₹2 lakh" },
  { value: 500000, label: "About ₹5 lakh" },
  { value: 1000000, label: "About ₹10 lakh" },
  { value: 2500000, label: "₹25 lakh or more" },
];

const verdictStyle: Record<Verdict["status"], { label: string; className: string; icon: typeof CheckCircle2 }> = {
  match: { label: "Looks like a match", className: "bg-primary text-primary-foreground", icon: CheckCircle2 },
  check: { label: "Check one thing", className: "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100", icon: AlertTriangle },
  no: { label: "Not for you now", className: "bg-secondary text-muted-foreground", icon: XCircle },
};

const SUGGESTIONS: Record<VoiceLang, string[]> = {
  "hi-IN": ["पीएम विश्वकर्मा के लिए कैसे अप्लाई करूं?", "मुद्रा लोन के लिए कौन से कागज़ चाहिए?", "मेरे लिए सबसे अच्छी योजना कौन सी है?"],
  "en-IN": ["How do I apply for PM Vishwakarma?", "What papers do I need for a Mudra loan?", "Which scheme is best for me?"],
};

type QA = { question: string; answer: string; language: VoiceLang };

export function YojanaMitra() {
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [openId, setOpenId] = useState<string | null>(null);
  const results = useMemo(() => matchSchemes(profile), [profile]);
  const matches = results.filter((r) => r.verdict.status === "match").length;
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setProfile((p) => ({ ...p, [key]: value }));

  const [lang, setLang] = useState<VoiceLang>("hi-IN");
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [history, setHistory] = useState<QA[]>([]);
  const recognition = useSpeechRecognition({ lang, onFinal: (t) => setQuestion(t) });
  const speech = useSpeechSynthesis(lang);

  async function ask(q = question) {
    if (!q.trim()) return;
    setAsking(true);
    setAskError("");
    try {
      const { answer } = await postJson<{ answer: string }>("/api/yojana", { question: q, language: lang, profile });
      setHistory((h) => [{ question: q, answer, language: lang }, ...h].slice(0, 5));
      setQuestion("");
    } catch (e) {
      setAskError(e instanceof Error ? e.message : "Couldn't get an answer. Please try again.");
    } finally {
      setAsking(false);
    }
  }

  const field = "space-y-1.5";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Yojana Mitra</p>
        <h1 className="font-headline text-3xl sm:text-4xl">
          Government help, <em className="text-primary">made simple.</em>
        </h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Answer a few questions to see which schemes fit you, what you get and which papers to keep ready. Then ask
          anything in Hindi or English.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Profile */}
        <form className="h-fit space-y-4 rounded-3xl border bg-card p-4 sm:p-6" onSubmit={(e) => e.preventDefault()}>
          <h2 className="font-headline text-xl font-semibold">About you</h2>
          <div className={field}>
            <Label htmlFor="y-trade">Your craft or trade</Label>
            <NativeSelect id="y-trade" value={profile.trade} onChange={(e) => set("trade", e.target.value)}>
              <optgroup label="PM Vishwakarma trades">
                {VISHWAKARMA_TRADES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </optgroup>
              <optgroup label="Other crafts">
                {OTHER_CRAFTS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </optgroup>
            </NativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className={field}>
              <Label htmlFor="y-age">Age</Label>
              <Input
                id="y-age"
                type="number"
                min={14}
                max={100}
                value={profile.age}
                onChange={(e) => set("age", Number(e.target.value))}
              />
            </div>
            <div className={field}>
              <Label htmlFor="y-gender">Gender</Label>
              <NativeSelect id="y-gender" value={profile.gender} onChange={(e) => set("gender", e.target.value as Profile["gender"])}>
                <option value="female">Woman</option>
                <option value="male">Man</option>
                <option value="other">Other</option>
              </NativeSelect>
            </div>
            <div className={field}>
              <Label htmlFor="y-social">Category</Label>
              <NativeSelect id="y-social" value={profile.social} onChange={(e) => set("social", e.target.value as Profile["social"])}>
                <option value="general">General</option>
                <option value="obc">OBC</option>
                <option value="sc">SC</option>
                <option value="st">ST</option>
                <option value="minority">Minority</option>
              </NativeSelect>
            </div>
            <div className={field}>
              <Label htmlFor="y-area">You live in</Label>
              <NativeSelect id="y-area" value={profile.area} onChange={(e) => set("area", e.target.value as Profile["area"])}>
                <option value="rural">Village (rural)</option>
                <option value="urban">Town or city</option>
              </NativeSelect>
            </div>
          </div>
          <div className={field}>
            <Label htmlFor="y-stage">Your business</Label>
            <NativeSelect id="y-stage" value={profile.stage} onChange={(e) => set("stage", e.target.value as Profile["stage"])}>
              <option value="existing">I already sell my work</option>
              <option value="new">I’m starting a new unit</option>
            </NativeSelect>
          </div>
          <div className={field}>
            <Label htmlFor="y-loan">Loan you need</Label>
            <NativeSelect id="y-loan" value={profile.loanNeed} onChange={(e) => set("loanNeed", Number(e.target.value))}>
              {LOAN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          {(
            [
              ["govtJobInFamily", "Someone in my family has a government job"],
              ["recentGovtLoan", "I took a government business loan (Mudra, PMEGP…) in the last 5 years"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={profile[key]}
                onChange={(e) => set(key, e.target.checked)}
                className="mt-0.5 size-4 accent-primary"
              />
              {label}
            </label>
          ))}
        </form>

        {/* Results */}
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            <strong className="text-foreground">{matches} schemes</strong> look like a match for you. Tap one to see benefits,
            documents and how to apply.
          </p>
          {results.map(({ scheme, verdict }) => {
            const style = verdictStyle[verdict.status];
            const open = openId === scheme.id;
            return (
              <div key={scheme.id} className={cn("rounded-3xl border bg-card", verdict.status === "no" && "opacity-75")}>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : scheme.id)}
                  aria-expanded={open}
                  className="flex w-full items-start gap-3 p-4 text-left sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-headline text-lg font-semibold">{scheme.name}</h3>
                      <span className="text-sm text-muted-foreground" lang="hi">
                        {scheme.nameHi}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{scheme.summary}</p>
                    <div className="mt-2 flex items-start gap-2 text-sm">
                      <Badge className={cn("shrink-0 gap-1 border-0", style.className)}>
                        <style.icon className="size-3" /> {style.label}
                      </Badge>
                      <span>{verdict.reason}</span>
                    </div>
                  </div>
                  <ChevronDown className={cn("mt-1 size-5 shrink-0 transition-transform", open && "rotate-180")} />
                </button>
                {open && (
                  <div className="grid gap-4 border-t px-4 py-4 sm:grid-cols-2 sm:px-5">
                    <div>
                      <p className="mb-2 font-medium">What you get</p>
                      <ul className="space-y-1.5 text-sm">
                        {scheme.benefits.map((b) => (
                          <li key={b} className="flex gap-2">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-2 font-medium">Keep these ready</p>
                      <ul className="space-y-1.5 text-sm">
                        {scheme.documents.map((d) => (
                          <li key={d} className="flex gap-2">
                            <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {d}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-col gap-3 rounded-2xl bg-accent p-4 text-sm text-accent-foreground sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                      <span>
                        <strong>How to apply:</strong> {scheme.apply.how} <em>By {scheme.by}.</em>
                      </span>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {scheme.infoUrl && (
                          <Button asChild size="sm" variant="outline" className="bg-background">
                            <a href={scheme.infoUrl} target="_blank" rel="noopener noreferrer">
                              Details on myScheme <ExternalLink />
                            </a>
                          </Button>
                        )}
                        <Button asChild size="sm">
                          <a href={scheme.apply.url} target="_blank" rel="noopener noreferrer">
                            Apply on official site <ExternalLink />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground">
            A guide, not a final decision: banks and offices decide eligibility. Details last checked {SCHEMES_CHECKED};
            always confirm on the official website. Registration on these portals is free, so never pay an agent.
          </p>
        </div>
      </div>

      {/* Ask */}
      <div className="rounded-3xl border bg-card p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-semibold">
            <MessageCircleQuestion className="size-5 text-primary" /> Ask Yojana Mitra
          </h2>
          <div className="flex gap-1 rounded-lg bg-secondary p-0.5 text-sm">
            {(["hi-IN", "en-IN"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={cn("rounded-md px-3 py-1", lang === l && "bg-primary text-primary-foreground")}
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
              aria-label={recognition.listening ? "Stop listening" : "Ask by voice"}
              className={cn("shrink-0", recognition.listening && "animate-pulse")}
            >
              {recognition.listening ? <MicOff /> : <Mic />}
            </Button>
          )}
          <Input
            value={recognition.listening && recognition.interim ? recognition.interim : question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask()}
            placeholder={lang === "hi-IN" ? "अपना सवाल पूछिए…" : "Ask your question…"}
            lang={lang}
            aria-label="Your question"
          />
          <Button type="button" onClick={() => ask()} disabled={asking || !question.trim()} className="shrink-0">
            {asking ? <Loader2 className="animate-spin" /> : <Send />} Ask
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS[lang].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              disabled={asking}
              lang={lang}
              className="rounded-full border bg-background px-3 py-1 text-sm hover:bg-secondary"
            >
              {s}
            </button>
          ))}
        </div>
        {recognition.error && <p className="mt-2 text-sm text-red-700 dark:text-red-300">{recognition.error}</p>}
        <div className="mt-3">
          <InlineError message={askError} />
        </div>

        <div className="mt-4 space-y-4">
          {history.map((qa, i) => (
            <div key={i} className="space-y-2">
              <p className="flex items-start gap-2 text-sm font-medium" lang={qa.language}>
                <HelpCircle className="mt-0.5 size-4 shrink-0 text-primary" /> {qa.question}
              </p>
              <div className="rounded-2xl bg-secondary/60 p-4">
                <p className="whitespace-pre-line text-sm leading-relaxed" lang={qa.language}>
                  {qa.answer}
                </p>
                {speech.supported && qa.language === lang && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 -ml-2"
                    onClick={() => (speech.speaking ? speech.stop() : speech.speak(qa.answer.replace(/[*#_]/g, "")))}
                  >
                    {speech.speaking ? <Square /> : <Volume2 />} {speech.speaking ? "Stop" : "Listen"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

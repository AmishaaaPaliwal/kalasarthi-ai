"use client";

import { useState } from "react";
import { Check, Loader2, Mic, Pause, Pencil, Play, Sparkles, Square, Trash2, Volume2 } from "lucide-react";
import { VoiceButton } from "@/components/VoiceButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechRecognition, type VoiceLang } from "@/hooks/use-speech-recognition";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { InlineError } from "@/components/ui/inline-error";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/client-api";
import { cn } from "@/lib/utils";

export type StoryState = {
  original: string;
  enhanced: string;
  final: string;
  language: string;
  artisanName: string;
  craft: string;
  region: string;
};

const LANGUAGE_NAMES: Record<string, string> = { hi: "Hindi", en: "English" };
export const languageName = (code: string) => LANGUAGE_NAMES[code.split("-")[0]] ?? code;

/** Guesses the language from the script: any Devanagari means Hindi. */
const detectLanguage = (text: string, fallback: string) =>
  /[\u0900-\u097F]/.test(text) ? "hi-IN" : /[a-z]/i.test(text) ? "en-IN" : fallback;

export function StoryStep({ value, onChange }: { value: StoryState; onChange: (next: StoryState) => void }) {
  const [lang, setLang] = useState<VoiceLang>("hi-IN");
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState("");
  const [voiceURI, setVoiceURI] = useState("");

  const set = (patch: Partial<StoryState>) => onChange({ ...value, ...patch });

  const recorder = useSpeechRecognition({
    lang,
    continuous: true,
    onFinal: (text) => {
      const original = value.original ? `${value.original} ${text}` : text;
      onChange({ ...value, original, final: "", enhanced: "", language: detectLanguage(original, lang) });
    },
  });

  const tts = useSpeechSynthesis(value.language || lang);

  function stopRecording() {
    recorder.stop();
    if (value.original) {
      toast({
        title: "Story recorded",
        description: `Captured ${value.original.length} characters. Language detected: ${languageName(value.language)}.`,
        variant: "success",
      });
    }
  }

  async function enhance() {
    setEnhancing(true);
    setEnhanceError("");
    try {
      const data = await postJson<{ story: string; language?: string }>("/api/enhance-story", {
        story: value.original,
        craft: value.craft,
      });
      set({ enhanced: data.story, language: data.language || value.language, final: "" });
      toast({ title: "Story enhanced", description: "Your story is now a buyer-ready narrative.", variant: "success" });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Enhancement failed. Please try again.";
      setEnhanceError(message);
      toast({ title: "Enhancement failed", description: message, variant: "error" });
    } finally {
      setEnhancing(false);
    }
  }

  function finalize(which: "original" | "enhanced") {
    tts.stop();
    set({ final: which === "enhanced" ? value.enhanced : value.original });
    toast({
      title: "Story finalized",
      description: `You chose the ${which} story. Pick a voice below to hear it.`,
      variant: "success",
    });
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="font-headline text-2xl font-semibold sm:text-3xl">Share your story</h2>
        <p className="mt-1 text-muted-foreground">Tell buyers about your product&apos;s craftsmanship and inspiration, in your own words.</p>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="flex w-full max-w-xs gap-1 rounded-xl bg-secondary p-1">
          {(["voice", "text"] as const).map((m) => (
            <Button
              key={m}
              type="button"
              size="sm"
              variant={mode === m ? "default" : "ghost"}
              onClick={() => {
                recorder.stop();
                setMode(m);
              }}
              className="flex-1 capitalize"
            >
              {m === "voice" ? <Mic /> : <Pencil />}
              {m}
            </Button>
          ))}
        </div>
        <div className="flex w-full max-w-xs gap-1 rounded-xl bg-secondary p-1" role="group" aria-label="Language">
          {(
            [
              ["hi-IN", "हिंदी"],
              ["en-IN", "English"],
            ] as const
          ).map(([code, label]) => (
            <Button
              key={code}
              type="button"
              size="sm"
              variant={lang === code ? "default" : "ghost"}
              onClick={() => {
                recorder.stop();
                setLang(code);
              }}
              aria-pressed={lang === code}
              className="flex-1"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {mode === "voice" && !value.final && (
        <div className="space-y-3 text-center">
          {recorder.supported ? (
            <>
              <button
                type="button"
                onClick={recorder.listening ? stopRecording : recorder.start}
                aria-pressed={recorder.listening}
                aria-label={recorder.listening ? "Stop recording" : "Start recording your story"}
                className={cn(
                  "mx-auto flex size-24 items-center justify-center rounded-full text-white shadow-xl ring-8 transition-all hover:scale-105",
                  recorder.listening ? "animate-pulse bg-red-500 ring-red-100" : "bg-primary ring-primary/15",
                )}
              >
                {recorder.listening ? <Square className="size-9" /> : <Mic className="size-10" />}
              </button>
              <p className="text-sm text-muted-foreground">
                {recorder.listening
                  ? "Recording your story… tap to stop"
                  : `Tap the mic and speak in ${lang === "hi-IN" ? "Hindi" : "English"}`}
              </p>
              {recorder.interim && <p className="italic text-muted-foreground">{recorder.interim}</p>}
            </>
          ) : (
            <p className="mx-auto max-w-md rounded-xl bg-yellow-50 p-3 text-sm text-yellow-800">
              Voice recording isn&apos;t supported in this browser. Try Chrome, Edge or Safari, or switch to Text.
            </p>
          )}
          {recorder.error && <p className="text-sm text-red-600">{recorder.error}</p>}
        </div>
      )}

      <div className="mx-auto max-w-3xl space-y-5">
        {/* Original story */}
        {!value.final && (
          <div className="space-y-2 rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="story">Your original story</Label>
              <div className="flex items-center gap-2">
                {value.original && <Badge variant="secondary">{languageName(value.language)}</Badge>}
                <span className="text-xs text-muted-foreground">{value.original.length} characters</span>
                {value.original && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => set({ original: "", enhanced: "", final: "" })}
                    aria-label="Clear story"
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            </div>
            <Textarea
              id="story"
              rows={4}
              value={value.original}
              lang={value.language.startsWith("hi") ? "hi" : undefined}
              onChange={(e) =>
                set({ original: e.target.value, enhanced: "", language: detectLanguage(e.target.value, lang) })
              }
              placeholder="Materials, how long it takes, who taught you, what makes it special…"
            />
            {value.original && !value.enhanced && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" onClick={enhance} disabled={enhancing} className="bg-success hover:bg-success/90">
                  {enhancing ? <Loader2 className="animate-spin" /> : <Sparkles />}
                  {enhancing ? "Enhancing…" : "Enhance with AI"}
                </Button>
                <Button type="button" variant="outline" onClick={() => finalize("original")}>
                  Skip, use as is
                </Button>
              </div>
            )}
            {value.original && !value.enhanced && <InlineError message={enhanceError} />}
          </div>
        )}

        {/* Enhanced story */}
        {value.enhanced && !value.final && (
          <div className="space-y-3 rounded-2xl border border-accent bg-accent/60 p-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-medium text-accent-foreground">
                <Sparkles className="size-4" /> Enhanced story
              </p>
              <span className="text-xs text-accent-foreground/70">{value.enhanced.length} characters</span>
            </div>
            <Textarea
              rows={7}
              value={value.enhanced}
              lang={value.language.startsWith("hi") ? "hi" : undefined}
              onChange={(e) => set({ enhanced: e.target.value })}
              className="bg-card"
            />
            <div className="rounded-xl bg-card p-4 text-center">
              <p className="font-headline text-lg">Ready to finalize your story?</p>
              <p className="text-sm text-muted-foreground">Choose your original or the enhanced version.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Button type="button" variant="outline" onClick={() => finalize("original")}>
                  <Check /> Finalize original
                </Button>
                <Button type="button" onClick={() => finalize("enhanced")}>
                  <Check /> Finalize enhanced
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Final story + audio */}
        {value.final && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Your final story</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => { tts.stop(); set({ final: "" }); }}>
                  <Pencil /> Edit
                </Button>
              </div>
              <p lang={value.language.startsWith("hi") ? "hi" : undefined} className="leading-relaxed whitespace-pre-line">
                {value.final}
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border bg-secondary/60 p-4">
              <p className="flex items-center gap-2 font-medium">
                <Volume2 className="size-4 text-primary" /> Audio story
              </p>
              {tts.voices.length > 0 ? (
                <>
                  <p className="text-sm text-muted-foreground">Pick a {languageName(value.language)} voice to narrate your story.</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {tts.voices.slice(0, 6).map((v) => (
                      <button
                        key={v.voiceURI}
                        type="button"
                        onClick={() => setVoiceURI(v.voiceURI)}
                        aria-pressed={(voiceURI || tts.voices[0].voiceURI) === v.voiceURI}
                        className={cn(
                          "rounded-xl border bg-card px-3 py-2 text-left text-sm transition hover:border-primary",
                          (voiceURI || tts.voices[0].voiceURI) === v.voiceURI && "border-primary ring-2 ring-primary/20",
                        )}
                      >
                        <span className="block font-medium">{v.name}</span>
                        <span className="text-xs text-muted-foreground">{v.lang}</span>
                      </button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    onClick={() => (tts.speaking ? tts.stop() : tts.speak(value.final, voiceURI || tts.voices[0].voiceURI))}
                  >
                    {tts.speaking ? <Pause /> : <Play />}
                    {tts.speaking ? "Stop audio" : "Play audio story"}
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This browser has no {languageName(value.language)} voice installed. The story will still be saved with your product.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(
            [
              ["artisanName", "Your name", "e.g. Meera Prajapat"],
              ["craft", "Craft", "e.g. Wood carving"],
              ["region", "Where it's made", "e.g. Jaipur, Rajasthan"],
            ] as const
          ).map(([key, label, placeholder]) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>
                {label} {key === "artisanName" && <span className="text-primary">*</span>}
              </Label>
              <div className="flex gap-2">
                <Input id={key} value={value[key]} placeholder={placeholder} onChange={(e) => set({ [key]: e.target.value })} />
                <VoiceButton lang={lang} label={label} onText={(t) => set({ [key]: t })} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// The Web Speech API isn't in TypeScript's DOM types yet, so describe the parts we use.
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type VoiceLang = "hi-IN" | "en-IN";

/** Mic button: listens once in the chosen language and hands back what was said. */
export function VoiceButton({
  lang,
  onText,
  label,
}: {
  lang: VoiceLang;
  onText: (text: string) => void;
  label: string;
}) {
  // false on the server, real answer in the browser, without a hydration mismatch
  const supported = useSyncExternalStore(
    () => () => {},
    () => getRecognition() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);

  if (!supported) return null;

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = getRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results, (r) => r[0].transcript).join(" ").trim();
      if (text) onText(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={listening ? `Stop listening for ${label}` : `Speak ${label}`}
      aria-pressed={listening}
      title={listening ? "Listening… tap to stop" : "Speak instead of typing"}
      className={`shrink-0 self-start rounded-full border px-3 py-2 text-sm transition ${
        listening ? "animate-pulse border-clay bg-clay text-white" : "border-sand bg-white hover:border-clay"
      }`}
    >
      {listening ? "● Listening" : "🎙️"}
    </button>
  );
}

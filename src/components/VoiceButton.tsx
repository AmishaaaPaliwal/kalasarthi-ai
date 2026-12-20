"use client";

import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeechRecognition, type VoiceLang } from "@/hooks/use-speech-recognition";

/** Small mic next to a field: listens for one phrase and hands back what was said. */
export function VoiceButton({ lang, onText, label }: { lang: VoiceLang; onText: (text: string) => void; label: string }) {
  const { supported, listening, start, stop } = useSpeechRecognition({ lang, onFinal: onText });
  if (!supported) return null;

  return (
    <Button
      type="button"
      size="icon"
      variant={listening ? "default" : "outline"}
      onClick={listening ? stop : start}
      aria-label={listening ? `Stop listening for ${label}` : `Speak ${label}`}
      aria-pressed={listening}
      title={listening ? "Listening… tap to stop" : "Speak instead of typing"}
      className={`shrink-0 ${listening ? "animate-pulse bg-green-600 hover:bg-green-700" : ""}`}
    >
      {listening ? <MicOff /> : <Mic />}
    </Button>
  );
}

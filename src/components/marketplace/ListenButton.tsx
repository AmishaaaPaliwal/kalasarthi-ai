"use client";

import { Pause, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";

/** Reads the artisan's story aloud with the browser's text-to-speech. */
export function ListenButton({ text, lang }: { text: string; lang: string }) {
  const tts = useSpeechSynthesis(lang);
  if (!tts.supported) return null;
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={() => (tts.speaking ? tts.stop() : tts.speak(text, tts.voices[0]?.voiceURI))}
    >
      {tts.speaking ? <Pause /> : <Volume2 />}
      {tts.speaking ? "Stop" : "Listen"}
    </Button>
  );
}

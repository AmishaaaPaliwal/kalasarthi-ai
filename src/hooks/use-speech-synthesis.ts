"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

function subscribeVoices(onChange: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", onChange);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", onChange);
}

let cachedVoices: SpeechSynthesisVoice[] = [];
function getVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return cachedVoices;
  const voices = window.speechSynthesis.getVoices();
  // Keep the same array object while nothing changed, as useSyncExternalStore requires.
  if (voices.length !== cachedVoices.length) cachedVoices = voices;
  return cachedVoices;
}
const noVoices: SpeechSynthesisVoice[] = [];

/** Text-to-speech in the browser: lists voices for a language and plays text aloud. */
export function useSpeechSynthesis(lang: string) {
  const allVoices = useSyncExternalStore(subscribeVoices, getVoices, () => noVoices);
  const prefix = lang.split("-")[0].toLowerCase();
  const voices = allVoices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const speak = useCallback(
    (text: string, voiceURI?: string) => {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      const voice = synth.getVoices().find((v) => v.voiceURI === voiceURI);
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      synth.speak(utterance);
    },
    [lang],
  );

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  return { supported: allVoices.length > 0, voices, speaking, speak, stop };
}

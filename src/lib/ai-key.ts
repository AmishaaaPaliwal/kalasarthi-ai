import "server-only";

/** Names people commonly give the Gemini key. GEMINI_API_KEY is the documented one. */
export const GEMINI_KEY_NAMES = [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
  "GEMINI_KEY",
  "NEXT_PUBLIC_GEMINI_API_KEY",
] as const;

/** The Gemini key and the variable it came from, or null when none is set. Read on the server only. */
export function geminiKey(): { key: string; name: string } | null {
  for (const name of GEMINI_KEY_NAMES) {
    const key = process.env[name]?.trim().replace(/^["']|["']$/g, "");
    if (key) return { key, name };
  }
  return null;
}

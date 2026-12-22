import { KeyRound } from "lucide-react";
import { geminiKey } from "@/lib/ai-key";

/** Shown when the server has no usable Gemini key, so the AI buttons don't fail silently. */
export function AiSetupNotice() {
  const found = geminiKey();
  if (found && !found.name.startsWith("NEXT_PUBLIC_")) return null;
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100">
      <KeyRound className="mt-0.5 size-5 shrink-0" />
      {found ? (
        <p>
          <strong>Rename your key.</strong> AI works, but the key is stored as <code>{found.name}</code>. Names that start
          with <code>NEXT_PUBLIC_</code> can end up in the browser. Rename it to <code>GEMINI_API_KEY</code> and redeploy.
        </p>
      ) : (
        <p>
          <strong>AI features are off.</strong> The server has no <code>GEMINI_API_KEY</code>. Get a free key from Google AI
          Studio, add it to your environment variables (on Vercel: Settings → Environment Variables, for Production) and
          redeploy. Everything else still works.
        </p>
      )}
    </div>
  );
}

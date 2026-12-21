import { KeyRound } from "lucide-react";

/** Shown when the server has no Gemini key, so the AI buttons don't fail silently. */
export function AiSetupNotice() {
  if (process.env.GEMINI_API_KEY?.trim()) return null;
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <KeyRound className="mt-0.5 size-5 shrink-0" />
      <p>
        <strong>AI features are off.</strong> The server has no <code>GEMINI_API_KEY</code>. Get a free key from Google AI
        Studio, add it to your environment variables (on Vercel: Settings → Environment Variables) and redeploy. Everything
        else still works.
      </p>
    </div>
  );
}

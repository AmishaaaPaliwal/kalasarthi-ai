"use client";

import { useState } from "react";
import { Loader2, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { firebaseAuthEnabled } from "@/lib/auth/config";
import { firebaseAuth } from "@/lib/auth/firebase-client";
import { cn } from "@/lib/utils";

/** Firebase error codes in words an artisan can act on. */
function friendly(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  const messages: Record<string, string> = {
    "auth/invalid-credential": "Wrong email or password.",
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
    "auth/weak-password": "Use a password with at least 6 characters.",
    "auth/too-many-requests": "Too many tries. Please wait a few minutes.",
    "auth/popup-closed-by-user": "The Google window was closed before signing in.",
    "auth/popup-blocked": "The browser blocked the Google window. Allow pop-ups and try again.",
    "auth/network-request-failed": "No internet connection. Please try again.",
    "auth/unauthorized-domain": "This website isn't allowed to sign in yet. Add it under Firebase → Authentication → Settings → Authorized domains.",
    "auth/operation-not-allowed": "This sign-in method isn't turned on in Firebase yet.",
  };
  return messages[code] ?? (err instanceof Error ? err.message : "Couldn't sign you in. Please try again.");
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  );
}

/** Only same-site paths, so the login page can't be used to send people elsewhere. */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") ? v : "/");

export function LoginForm({ demoEnabled }: { demoEnabled: boolean }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | "demo" | "reset" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const done = () => window.location.assign(safeNext(new URLSearchParams(window.location.search).get("next")));

  /** Swaps the Firebase sign-in for our own httpOnly session cookie. */
  async function startSession(idToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn't sign you in.");
  }

  async function run(kind: NonNullable<typeof busy>, task: () => Promise<void>) {
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (e) {
      setError(friendly(e));
      setBusy(null);
    }
  }

  const withEmail = (e: React.FormEvent) => {
    e.preventDefault();
    return run("email", async () => {
      const auth = await firebaseAuth();
      const { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } = await import("firebase/auth");
      if (mode === "signup") {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        if (name.trim()) await updateProfile(user, { displayName: name.trim() });
        await startSession(await user.getIdToken(true));
      } else {
        const { user } = await signInWithEmailAndPassword(auth, email, password);
        await startSession(await user.getIdToken());
      }
      done();
    });
  };

  const withGoogle = () =>
    run("google", async () => {
      const auth = await firebaseAuth();
      const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
      const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
      await startSession(await user.getIdToken());
      done();
    });

  const resetPassword = () =>
    run("reset", async () => {
      if (!email) throw new Error("Type your email above first.");
      const { sendPasswordResetEmail } = await import("firebase/auth");
      await sendPasswordResetEmail(await firebaseAuth(), email);
      setNotice("Check your email for a link to set a new password.");
      setBusy(null);
    });

  return (
    <div className="space-y-5">
      {firebaseAuthEnabled ? (
        <>
          <Button type="button" variant="outline" className="h-11 w-full bg-background" onClick={withGoogle} disabled={!!busy}>
            {busy === "google" ? <Loader2 className="animate-spin" /> : <GoogleMark />} Continue with Google
          </Button>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1" role="tablist">
            {(
              [
                ["signin", "Sign in"],
                ["signup", "Create account"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-lg py-2 text-sm font-medium",
                  mode === m ? "bg-background shadow-xs" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={withEmail} className="space-y-3">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="l-name">Your name</Label>
                <Input id="l-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="l-email">Email</Label>
              <Input id="l-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="l-password">Password</Label>
                {mode === "signin" && (
                  <button type="button" onClick={resetPassword} className="text-xs text-primary hover:underline" disabled={!!busy}>
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                id="l-password"
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
              />
            </div>
            <Button type="submit" className="h-11 w-full" disabled={!!busy}>
              {busy === "email" ? <Loader2 className="animate-spin" /> : <Mail />}
              {mode === "signup" ? "Create account" : "Sign in"}
            </Button>
          </form>
        </>
      ) : (
        <p className="rounded-xl bg-secondary p-4 text-sm text-muted-foreground">
          Accounts aren&apos;t set up on this site yet, so only the demo account is available. Add the Firebase settings
          from the README to turn on Google and email sign-in.
        </p>
      )}

      <InlineError message={error} />
      {notice && <p className="rounded-lg bg-secondary px-3 py-2 text-sm">{notice}</p>}

      {demoEnabled && (
        // A plain form post, so the demo works even before the page's JavaScript has loaded.
        <form method="post" action="/api/auth/demo" onSubmit={() => setBusy("demo")}>
          <Button
            type="submit"
            variant={firebaseAuthEnabled ? "ghost" : "default"}
            className={cn("w-full", firebaseAuthEnabled ? "text-primary" : "h-11")}
            disabled={busy !== null && busy !== "demo"}
          >
            {busy === "demo" ? <Loader2 className="animate-spin" /> : <Sparkles />} Try the demo account
          </Button>
        </form>
      )}
    </div>
  );
}

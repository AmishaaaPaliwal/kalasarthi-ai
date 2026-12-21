"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { firebaseAuthEnabled } from "@/lib/auth/config";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    if (firebaseAuthEnabled) {
      const { firebaseAuth } = await import("@/lib/auth/firebase-client");
      await (await firebaseAuth()).signOut().catch(() => {});
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <Button variant="ghost" size="icon" onClick={signOut} disabled={busy} aria-label="Sign out" title="Sign out">
      {busy ? <Loader2 className="animate-spin" /> : <LogOut />}
    </Button>
  );
}

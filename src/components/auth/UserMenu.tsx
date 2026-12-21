import Link from "next/link";
import { connection } from "next/server";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getUser } from "@/lib/auth/session";
import { SignOutButton } from "./SignOutButton";

/** The signed-in artisan's name and a sign-out button, or a sign-in link. */
export async function UserMenu() {
  await connection();
  const user = await getUser();
  if (!user) {
    return (
      <Button asChild variant="outline" className="h-10 rounded-full">
        <Link href="/login">
          <LogIn /> Sign in
        </Link>
      </Button>
    );
  }
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className="flex items-center gap-2">
      <div className="hidden text-right leading-tight lg:block">
        <p className="text-sm font-medium">{user.name}</p>
        <p className="text-xs text-muted-foreground">{user.demo ? "Demo account" : user.email}</p>
      </div>
      <span
        className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-foreground"
        title={user.name}
        aria-hidden
      >
        {initials}
      </span>
      <SignOutButton />
    </div>
  );
}

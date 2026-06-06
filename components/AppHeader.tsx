"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AppHeader({ email }: { email?: string | null }) {
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-4">
      <Link
        href="/start"
        className="text-sunrise font-display text-2xl font-semibold"
      >
        Starlight
      </Link>
      <nav className="flex items-center gap-5 text-sm">
        <Link
          href="/history"
          className="text-muted transition-colors hover:text-foreground"
        >
          History
        </Link>
        {email && (
          <button
            onClick={signOut}
            className="rounded-full border border-border px-4 py-1.5 text-foreground/80 transition-colors hover:bg-background"
          >
            Sign out
          </button>
        )}
      </nav>
    </header>
  );
}

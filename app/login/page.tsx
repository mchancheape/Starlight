"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/start";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        // If email confirmation is on, there's no session yet.
        if (!data.session) {
          setNotice(
            "Check your inbox to confirm your email, then sign in. (You can also turn off email confirmation in Supabase for easier testing — see SETUP.md.)",
          );
          setMode("signin");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <Link
          href="/"
          className="text-sunrise font-display text-4xl font-semibold"
        >
          Starlight
        </Link>
        <p className="mt-2 text-muted">
          {mode === "signin" ? "Welcome back." : "Create your account."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
      >
        <label className="block text-sm font-medium text-foreground/80">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 outline-none focus:border-sun-amber focus:ring-2 focus:ring-sun-yellow/50"
            placeholder="you@example.com"
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-foreground/80">
          Password
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 outline-none focus:border-sun-amber focus:ring-2 focus:ring-sun-yellow/50"
            placeholder="At least 6 characters"
          />
        </label>

        {error && (
          <p className="mt-4 rounded-lg bg-sun-red/10 px-3 py-2 text-sm text-sun-red">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-4 rounded-lg bg-sun-amber/10 px-3 py-2 text-sm text-foreground/80">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-full px-6 py-3 font-medium text-white shadow-md shadow-sun-coral/30 transition-transform hover:scale-[1.02] disabled:opacity-60"
          style={{
            background:
              "linear-gradient(100deg, #ff9e3d 0%, #ff6b4a 55%, #e8413a 100%)",
          }}
        >
          {loading
            ? "One moment…"
            : mode === "signin"
              ? "Sign in"
              : "Sign up"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
        <button
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
            setNotice(null);
          }}
          className="font-medium text-sun-coral underline-offset-2 hover:underline"
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </main>
  );
}

import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import RatingDial from "@/components/RatingDial";
import StarlTicks from "@/components/StarlTicks";
import type { SessionSummary, StarlScores } from "@/lib/types";

export default async function SummaryPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/summary/${sessionId}`);

  const { data: session } = await supabase
    .from("sessions")
    .select("id, job_title, overall_rating, summary, status")
    .eq("id", sessionId)
    .single();
  if (!session) notFound();
  if (!session.summary) redirect(`/interview/${sessionId}`);

  const summary = session.summary as SessionSummary;

  const { data: questions } = await supabase
    .from("questions")
    .select("id, position, prompt, answers(scores, score_total)")
    .eq("session_id", sessionId)
    .order("position", { ascending: true });

  return (
    <>
      <AppHeader email={user.email} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <p className="text-sm text-muted">
          Results · <span className="font-medium text-foreground/80">{session.job_title}</span>
        </p>

        {/* Hero */}
        <div className="mt-4 flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-8 text-center">
          <RatingDial value={summary.overall_rating} />
          <h1 className="text-sunrise font-display text-3xl font-semibold">
            {summary.headline}
          </h1>
          <p className="max-w-md text-muted">{summary.encouragement}</p>
        </div>

        {/* Strengths & improvements */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-lg text-foreground">Strengths</h2>
            <ul className="mt-3 space-y-2 text-sm text-foreground/90">
              {summary.strengths.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-sun-amber">✦</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-lg text-foreground">To work on</h2>
            <ul className="mt-3 space-y-2 text-sm text-foreground/90">
              {summary.improvements.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-sun-coral">→</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Pattern analysis */}
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg text-foreground">Your patterns</h2>
          <p className="mt-2 text-foreground/90">{summary.pattern_analysis}</p>
          <p className="mt-4 rounded-lg bg-sun-yellow/15 px-4 py-3 text-sm text-foreground/90">
            💡 {summary.data_stats_note}
          </p>
        </div>

        {/* Per-question review */}
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg text-foreground">
            Question-by-question
          </h2>
          <ul className="mt-4 space-y-5">
            {(questions ?? []).map((q) => {
              const a = (q.answers as unknown as {
                scores: StarlScores;
                score_total: number;
              }[])?.[0];
              return (
                <li key={q.id} className="border-b border-border pb-4 last:border-0">
                  <p className="text-sm text-foreground/90">
                    <span className="text-muted">Q{q.position}.</span> {q.prompt}
                  </p>
                  {a ? (
                    <div className="mt-3 flex items-center justify-between gap-4">
                      <StarlTicks scores={a.scores} animate={false} size="sm" />
                      <span className="font-display text-lg text-foreground">
                        {a.score_total}
                        <span className="text-sm text-muted">/10</span>
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">Not answered.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* CTAs */}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/start"
            className="flex-1 rounded-full px-6 py-3 text-center font-medium text-white shadow-md transition-transform hover:scale-[1.01]"
            style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a,#e8413a)" }}
          >
            Practise another role
          </Link>
          <Link
            href="/history"
            className="rounded-full border border-border px-6 py-3 text-center text-foreground/80 transition-colors hover:bg-surface"
          >
            View history
          </Link>
        </div>
      </main>
    </>
  );
}

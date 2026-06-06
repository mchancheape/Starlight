import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import InterviewRunner, {
  type RunnerQuestion,
} from "@/components/InterviewRunner";
import type { ScoredAnswer, StarlKey, StarlScores } from "@/lib/types";

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/interview/${sessionId}`);

  const { data: session } = await supabase
    .from("sessions")
    .select("id, job_title, status")
    .eq("id", sessionId)
    .single();
  if (!session) notFound();
  if (session.status === "completed") redirect(`/summary/${sessionId}`);

  const { data: questions } = await supabase
    .from("questions")
    .select("id, position, prompt, target_competency")
    .eq("session_id", sessionId)
    .order("position", { ascending: true });

  if (!questions || questions.length === 0) notFound();

  const questionIds = questions.map((q) => q.id);
  const { data: answers } = await supabase
    .from("answers")
    .select(
      "question_id, scores, score_total, missing, used_data_stats, feedback, example_answer",
    )
    .in("question_id", questionIds);

  const initialAnswers: Record<string, ScoredAnswer> = {};
  for (const a of answers ?? []) {
    initialAnswers[a.question_id] = {
      scores: a.scores as StarlScores,
      score_total: a.score_total,
      missing: (a.missing as StarlKey[]) ?? [],
      used_data_or_stats: a.used_data_stats,
      feedback: a.feedback ?? "",
      example_answer: a.example_answer ?? "",
    };
  }

  return (
    <>
      <AppHeader email={user.email} />
      <main className="flex-1">
        <div className="mx-auto max-w-2xl px-6 pt-6">
          <p className="text-sm text-muted">
            Mock interview ·{" "}
            <span className="font-medium text-foreground/80">
              {session.job_title}
            </span>
          </p>
        </div>
        <InterviewRunner
          sessionId={sessionId}
          questions={questions as RunnerQuestion[]}
          initialAnswers={initialAnswers}
        />
      </main>
    </>
  );
}

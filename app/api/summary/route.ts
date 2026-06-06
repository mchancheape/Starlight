import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { summarizeSession } from "@/lib/coach";
import type { StarlKey, StarlScores } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return bad("You must be signed in.", 401);

  let payload: { sessionId?: string };
  try {
    payload = await request.json();
  } catch {
    return bad("Invalid request.");
  }
  const sessionId = payload.sessionId;
  if (!sessionId) return bad("Missing session.");

  const { data: session } = await supabase
    .from("sessions")
    .select("id, job_title")
    .eq("id", sessionId)
    .single();
  if (!session) return bad("Session not found.", 404);

  const { data: questions } = await supabase
    .from("questions")
    .select("id, position, prompt, answers(scores, score_total, used_data_stats)")
    .eq("session_id", sessionId)
    .order("position", { ascending: true });

  const answers = (questions ?? [])
    .map((q) => {
      const a = (q.answers as unknown as {
        scores: StarlScores;
        score_total: number;
        used_data_stats: boolean;
      }[])?.[0];
      if (!a) return null;
      return {
        question: q.prompt,
        scores: a.scores as Record<StarlKey, { present: boolean }>,
        score_total: a.score_total,
        used_data_stats: a.used_data_stats,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (answers.length === 0) {
    return bad("Answer at least one question before finishing.", 422);
  }

  try {
    const summary = await summarizeSession({
      jobTitle: session.job_title,
      answers,
    });

    const { error: updErr } = await supabase
      .from("sessions")
      .update({
        overall_rating: summary.overall_rating,
        summary,
        status: "completed",
      })
      .eq("id", sessionId);
    if (updErr) return bad(`Couldn't save the summary: ${updErr.message}`, 500);

    return NextResponse.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Summary failed.";
    return bad(message, 502);
  }
}

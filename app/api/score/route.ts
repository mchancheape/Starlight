import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scoreAnswer } from "@/lib/coach";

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

  let payload: { questionId?: string; transcript?: string };
  try {
    payload = await request.json();
  } catch {
    return bad("Invalid request.");
  }
  const questionId = payload.questionId;
  const transcript = (payload.transcript || "").trim();
  if (!questionId) return bad("Missing question.");
  if (transcript.length < 15) {
    return bad("That answer is too short to score — give it a proper go!");
  }

  // Fetch the question + its session. RLS ensures it belongs to this user.
  const { data: question, error: qErr } = await supabase
    .from("questions")
    .select("id, prompt, target_competency, session_id, sessions(job_title)")
    .eq("id", questionId)
    .single();
  if (qErr || !question) return bad("Question not found.", 404);

  const jobTitle =
    (question.sessions as unknown as { job_title?: string } | null)?.job_title ??
    "this role";

  try {
    const result = await scoreAnswer({
      jobTitle,
      question: question.prompt,
      targetCompetency: question.target_competency ?? "",
      transcript,
    });

    // Upsert: re-answering a question replaces the previous score.
    await supabase.from("answers").delete().eq("question_id", questionId);
    const { error: insErr } = await supabase.from("answers").insert({
      question_id: questionId,
      transcript,
      scores: result.scores,
      score_total: result.score_total,
      missing: result.missing,
      used_data_stats: result.used_data_or_stats,
      feedback: result.feedback,
      example_answer: result.example_answer,
    });
    if (insErr) {
      console.error("[score] answers insert failed:", insErr);
      return bad(`Couldn't save your answer: ${insErr.message}`, 500);
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("[score] error:", err);
    const message = err instanceof Error ? err.message : "Scoring failed.";
    return bad(message, 502);
  }
}

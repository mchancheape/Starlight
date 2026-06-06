import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { createClient } from "@/lib/supabase/server";
import { resolveJobDescription, generateQuestions } from "@/lib/coach";
import type { CvContent, JobSource, NumQuestions } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60; // JD research + question generation can take a while

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return bad("You must be signed in.", 401);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return bad("Expected a multipart form submission.");
  }

  const file = form.get("cv");
  const source = String(form.get("jobSource") || "") as JobSource;
  const value = String(form.get("jobValue") || "").trim();
  const numQuestions = Number(form.get("numQuestions")) as NumQuestions;

  if (!(file instanceof File) || file.size === 0) {
    return bad("Please attach your CV (PDF or DOCX).");
  }
  if (file.size > 10 * 1024 * 1024) {
    return bad("That CV is larger than 10 MB. Please upload a smaller file.");
  }
  if (!["paste", "link", "title"].includes(source)) {
    return bad("Please tell us about the job.");
  }
  if (!value) {
    return bad(
      source === "title"
        ? "Please enter a job title."
        : source === "link"
          ? "Please paste the job posting link."
          : "Please paste the job description.",
    );
  }
  if (![5, 10, 15].includes(numQuestions)) {
    return bad("Please choose 5, 10, or 15 questions.");
  }

  // ── Read + classify the CV ───────────────────────────────────────────────
  const name = file.name || "cv";
  const lower = name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  let cv: CvContent;
  try {
    if (lower.endsWith(".pdf") || file.type === "application/pdf") {
      cv = { kind: "pdf", base64: buffer.toString("base64") };
    } else if (lower.endsWith(".docx") || file.type.includes("word")) {
      const { value: text } = await mammoth.extractRawText({ buffer });
      if (!text.trim()) return bad("We couldn't read any text from that DOCX.");
      cv = { kind: "text", text };
    } else if (lower.endsWith(".txt")) {
      cv = { kind: "text", text: buffer.toString("utf8") };
    } else {
      return bad("Please upload a PDF, DOCX, or TXT file.");
    }
  } catch {
    return bad("We couldn't read that CV file. Try a PDF instead.");
  }

  // ── Store the original CV (private, per-user folder) ─────────────────────
  const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const cvPath = `${user.id}/${Date.now()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from("cvs")
    .upload(cvPath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) {
    return bad(`Couldn't store your CV: ${uploadError.message}`, 500);
  }

  // ── Resolve the job + generate questions (Claude) ────────────────────────
  try {
    const job = await resolveJobDescription(source, value);
    if (!job.jobDescription) {
      return bad(job.fetchNote || "We couldn't read that job posting.", 422);
    }

    const { jobTitle, questions } = await generateQuestions({
      cv,
      jobDescription: job.jobDescription,
      providedTitle: job.jobTitle || (source === "title" ? value : ""),
      numQuestions,
    });

    if (!questions.length) {
      return bad("We couldn't generate questions. Please try again.", 502);
    }

    // ── Persist session + questions ────────────────────────────────────────
    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .insert({
        user_id: user.id,
        job_title: jobTitle,
        job_source: source,
        job_description: job.jobDescription,
        cv_path: cvPath,
        num_questions: numQuestions,
        status: "in_progress",
      })
      .select("id")
      .single();
    if (sessionError || !session) {
      return bad(`Couldn't save the session: ${sessionError?.message}`, 500);
    }

    const rows = questions.map((q, i) => ({
      session_id: session.id,
      position: i + 1,
      prompt: q.prompt,
      target_competency: q.target_competency,
    }));
    const { error: questionsError } = await supabase
      .from("questions")
      .insert(rows);
    if (questionsError) {
      return bad(`Couldn't save the questions: ${questionsError.message}`, 500);
    }

    return NextResponse.json({ sessionId: session.id });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong with the AI.";
    return bad(message, 502);
  }
}

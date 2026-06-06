"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import StarlTicks from "@/components/StarlTicks";
import { useSpeechRecognition } from "@/lib/useSpeechRecognition";
import { STARL_LABELS, type ScoredAnswer } from "@/lib/types";

export interface RunnerQuestion {
  id: string;
  position: number;
  prompt: string;
  target_competency: string | null;
}

function scoreColor(score: number) {
  if (score >= 8) return "#2e9e5b"; // green
  if (score >= 5) return "#ff9e3d"; // amber
  return "#e8413a"; // red
}

export default function InterviewRunner({
  sessionId,
  questions,
  initialAnswers,
}: {
  sessionId: string;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, ScoredAnswer>;
}) {
  const router = useRouter();
  const [results, setResults] =
    useState<Record<string, ScoredAnswer>>(initialAnswers);
  const firstUnanswered = Math.max(
    0,
    questions.findIndex((q) => !initialAnswers[q.id]),
  );
  const [index, setIndex] = useState(
    firstUnanswered === -1 ? questions.length - 1 : firstUnanswered,
  );
  const [scoring, setScoring] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExample, setShowExample] = useState(false);

  const speech = useSpeechRecognition();
  const question = questions[index];
  const result = results[question.id];
  const isLast = index === questions.length - 1;
  const allAnswered = questions.every((q) => results[q.id]);

  // Reset the answer surface whenever we move to an unanswered question.
  useEffect(() => {
    if (!results[question.id]) {
      speech.reset();
      setShowExample(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  async function submitAnswer() {
    setError(null);
    if (speech.listening) speech.stop();
    const transcript = speech.transcript.trim();
    if (transcript.length < 15) {
      setError("Give the question a proper go before scoring (a sentence or two at least).");
      return;
    }
    setScoring(true);
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, transcript }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scoring failed.");
      setResults((prev) => ({ ...prev, [question.id]: data as ScoredAnswer }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scoring failed.");
    } finally {
      setScoring(false);
    }
  }

  function retry() {
    setResults((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
    speech.reset();
    setShowExample(false);
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't build your summary.");
      router.push(`/summary/${sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't build your summary.");
      setFinishing(false);
    }
  }

  if (finishing) {
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <motion.div
          className="h-16 w-16 rounded-full"
          style={{ background: "radial-gradient(circle,#ffd24a,#ff6b4a)" }}
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
        <p className="font-display text-xl">Pulling together your results…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>
            Question {index + 1} of {questions.length}
          </span>
          {question.target_competency && (
            <span className="rounded-full bg-sun-yellow/20 px-3 py-1 text-xs font-medium text-foreground/80">
              {question.target_competency}
            </span>
          )}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${((index + (result ? 1 : 0)) / questions.length) * 100}%`,
              background: "linear-gradient(90deg,#ffd24a,#ff6b4a)",
            }}
          />
        </div>
      </div>

      {/* Question */}
      <h2 className="font-display text-2xl leading-snug text-foreground">
        {question.prompt}
      </h2>

      <AnimatePresence mode="wait">
        {!result ? (
          // ── Answering ───────────────────────────────────────────────────
          <motion.div
            key="answering"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-6"
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => (speech.listening ? speech.stop() : speech.start())}
                disabled={!speech.supported}
                className="inline-flex items-center gap-2 rounded-full px-5 py-3 font-medium text-white shadow-md disabled:opacity-50"
                style={{
                  background: speech.listening
                    ? "linear-gradient(100deg,#e8413a,#ff6b4a)"
                    : "linear-gradient(100deg,#ff9e3d,#ff6b4a)",
                }}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white ${speech.listening ? "animate-pulse" : ""}`}
                />
                {speech.listening ? "Stop recording" : "Record answer"}
              </button>
              {speech.listening && (
                <span className="text-sm text-muted">Listening… speak naturally.</span>
              )}
            </div>

            {!speech.supported && (
              <p className="mt-3 rounded-lg bg-sun-amber/10 px-3 py-2 text-sm text-foreground/80">
                Voice input isn&apos;t available in this browser — type your
                answer below (or switch to Chrome/Edge).
              </p>
            )}

            <textarea
              value={speech.transcript}
              onChange={(e) => speech.setManual(e.target.value)}
              rows={6}
              placeholder="Your spoken answer appears here — or type it. Aim for a full STAR-L story."
              className="mt-4 w-full rounded-xl border border-border bg-surface px-4 py-3 outline-none focus:border-sun-amber focus:ring-2 focus:ring-sun-yellow/40"
            />

            {error && (
              <p className="mt-3 rounded-lg bg-sun-red/10 px-4 py-2 text-sm text-sun-red">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={submitAnswer}
              disabled={scoring}
              className="mt-4 w-full rounded-full px-6 py-3.5 font-medium text-white shadow-lg shadow-sun-coral/30 transition-transform hover:scale-[1.01] disabled:opacity-60"
              style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a,#e8413a)" }}
            >
              {scoring ? "Scoring your answer…" : "Done — score my answer"}
            </button>
          </motion.div>
        ) : (
          // ── Revealed ────────────────────────────────────────────────────
          <motion.div
            key="revealed"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            <div className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex items-center justify-between gap-4">
                <StarlTicks scores={result.scores} />
                <div className="flex flex-col items-center">
                  <span
                    className="font-display text-3xl font-semibold"
                    style={{ color: scoreColor(result.score_total) }}
                  >
                    {result.score_total}
                    <span className="text-lg text-muted">/10</span>
                  </span>
                  <span className="text-xs text-muted">score</span>
                </div>
              </div>

              {result.missing.length > 0 && (
                <p className="mt-5 rounded-lg bg-sun-coral/10 px-4 py-3 text-sm text-foreground/90">
                  <strong>Missing:</strong>{" "}
                  {result.missing.map((m) => STARL_LABELS[m]).join(", ")}. Try
                  weaving these in next time.
                </p>
              )}

              {!result.used_data_or_stats && (
                <p className="mt-3 rounded-lg bg-sun-yellow/15 px-4 py-3 text-sm text-foreground/90">
                  💡 Add concrete <strong>data or stats</strong> — numbers make
                  your impact land (e.g. &ldquo;cut load time by 40%&rdquo;).
                </p>
              )}

              <p className="mt-4 text-foreground/90">{result.feedback}</p>

              <button
                type="button"
                onClick={() => setShowExample((s) => !s)}
                className="mt-4 text-sm font-medium text-sun-coral underline-offset-2 hover:underline"
              >
                {showExample ? "Hide example answer" : "See a model answer"}
              </button>
              {showExample && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-3 rounded-lg border border-border bg-background px-4 py-3 text-sm italic text-foreground/80"
                >
                  {result.example_answer}
                </motion.p>
              )}
            </div>

            {error && (
              <p className="mt-3 rounded-lg bg-sun-red/10 px-4 py-2 text-sm text-sun-red">
                {error}
              </p>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={retry}
                className="rounded-full border border-border px-5 py-3 text-foreground/80 transition-colors hover:bg-surface"
              >
                Try again
              </button>
              {!isLast ? (
                <button
                  type="button"
                  onClick={() => setIndex((i) => i + 1)}
                  className="flex-1 rounded-full px-6 py-3 font-medium text-white shadow-md transition-transform hover:scale-[1.01]"
                  style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a)" }}
                >
                  Next question →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  disabled={!allAnswered}
                  className="flex-1 rounded-full px-6 py-3 font-medium text-white shadow-md transition-transform hover:scale-[1.01] disabled:opacity-60"
                  style={{ background: "linear-gradient(100deg,#ff6b4a,#e8413a)" }}
                >
                  See my results →
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

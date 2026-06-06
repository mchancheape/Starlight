"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { JobSource, NumQuestions } from "@/lib/types";

const JOB_TABS: { key: JobSource; label: string; hint: string }[] = [
  { key: "paste", label: "Paste description", hint: "Paste the full job description text." },
  { key: "link", label: "Paste a link", hint: "Paste the job posting URL (we'll try to read it)." },
  { key: "title", label: "Just a job title", hint: "We'll research a typical description for this role." },
];

const COUNTS: NumQuestions[] = [5, 10, 15];

export default function IntakeForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [source, setSource] = useState<JobSource>("paste");
  const [value, setValue] = useState("");
  const [numQuestions, setNumQuestions] = useState<NumQuestions>(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Please attach your CV first.");
    if (!value.trim()) return setError("Please tell us about the job you're targeting.");

    setLoading(true);
    try {
      const body = new FormData();
      body.set("cv", file);
      body.set("jobSource", source);
      body.set("jobValue", value);
      body.set("numQuestions", String(numQuestions));

      const res = await fetch("/api/sessions", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");

      router.push(`/interview/${data.sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  const activeTab = JOB_TABS.find((t) => t.key === source)!;

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-6 py-20 text-center">
        <motion.div
          className="h-16 w-16 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, #ffd24a 0%, #ff9e3d 55%, #ff6b4a 100%)",
          }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
        <div>
          <p className="font-display text-xl text-foreground">
            Reading your CV and preparing your questions…
          </p>
          <p className="mt-2 text-sm text-muted">
            This can take up to a minute. Hang tight — we&apos;re tailoring
            everything to your target role.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* CV upload */}
      <section>
        <h2 className="font-display text-xl text-foreground">1. Your CV</h2>
        <p className="mt-1 text-sm text-muted">PDF, DOCX, or TXT — up to 10 MB.</p>
        <label
          className="mt-3 flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 border-dashed border-border bg-surface px-5 py-6 transition-colors hover:border-sun-amber"
        >
          <span className="text-foreground/80">
            {fileName ?? "Choose a file or drag it here"}
          </span>
          <span
            className="rounded-full px-4 py-2 text-sm font-medium text-white"
            style={{ background: "linear-gradient(100deg,#ff9e3d,#ff6b4a)" }}
          >
            Browse
          </span>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf"
            className="hidden"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
        </label>
      </section>

      {/* Job input */}
      <section>
        <h2 className="font-display text-xl text-foreground">2. The job you want</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {JOB_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSource(tab.key);
                setValue("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                source === tab.key
                  ? "bg-sun-coral text-white"
                  : "border border-border bg-surface text-foreground/70 hover:bg-background"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{activeTab.hint}</p>

        {source === "paste" ? (
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            rows={6}
            placeholder="Paste the job description here…"
            className="mt-3 w-full rounded-xl border border-border bg-surface px-4 py-3 outline-none focus:border-sun-amber focus:ring-2 focus:ring-sun-yellow/40"
          />
        ) : (
          <input
            type={source === "link" ? "url" : "text"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={
              source === "link"
                ? "https://company.com/careers/role"
                : "e.g. Product Marketing Manager"
            }
            className="mt-3 w-full rounded-xl border border-border bg-surface px-4 py-3 outline-none focus:border-sun-amber focus:ring-2 focus:ring-sun-yellow/40"
          />
        )}
      </section>

      {/* Question count */}
      <section>
        <h2 className="font-display text-xl text-foreground">3. How many questions?</h2>
        <div className="mt-3 flex gap-3">
          {COUNTS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNumQuestions(n)}
              className={`flex-1 rounded-xl border px-4 py-4 text-center transition-colors ${
                numQuestions === n
                  ? "border-sun-amber bg-sun-yellow/15"
                  : "border-border bg-surface hover:bg-background"
              }`}
            >
              <span className="block font-display text-2xl text-foreground">{n}</span>
              <span className="text-xs text-muted">questions</span>
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p className="rounded-lg bg-sun-red/10 px-4 py-3 text-sm text-sun-red">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full rounded-full px-6 py-4 text-lg font-medium text-white shadow-lg shadow-sun-coral/30 transition-transform hover:scale-[1.01] focus:outline-none focus-visible:ring-4 focus-visible:ring-sun-yellow/60"
        style={{
          background: "linear-gradient(100deg,#ff9e3d 0%,#ff6b4a 55%,#e8413a 100%)",
        }}
      >
        Start my interview →
      </button>
    </form>
  );
}

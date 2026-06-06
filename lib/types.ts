// Shared types for Starlight's coaching domain.

export type StarlKey = "situation" | "task" | "action" | "result" | "learning";

export const STARL_KEYS: StarlKey[] = [
  "situation",
  "task",
  "action",
  "result",
  "learning",
];

export const STARL_LABELS: Record<StarlKey, string> = {
  situation: "Situation",
  task: "Task",
  action: "Action",
  result: "Result",
  learning: "Learning",
};

export interface StarlElement {
  present: boolean;
  evidence: string;
}

export type StarlScores = Record<StarlKey, StarlElement>;

/** The scoring of a single spoken/typed answer. */
export interface ScoredAnswer {
  scores: StarlScores;
  used_data_or_stats: boolean;
  score_total: number; // 0–10
  missing: StarlKey[];
  feedback: string;
  example_answer: string;
}

export interface GeneratedQuestion {
  prompt: string;
  target_competency: string;
}

/** Result of resolving the target job into a usable knowledge base. */
export interface JobResolution {
  jobTitle: string;
  jobDescription: string;
  /** Set when a link couldn't be fetched and we fell back. */
  fetchNote?: string;
}

/** Overall session wrap-up. */
export interface SessionSummary {
  overall_rating: number; // 0–100
  headline: string;
  strengths: string[];
  improvements: string[];
  pattern_analysis: string;
  data_stats_note: string;
  encouragement: string;
}

export type JobSource = "paste" | "link" | "title";
export type NumQuestions = 5 | 10 | 15;

/** How the CV is handed to Claude. */
export type CvContent =
  | { kind: "pdf"; base64: string }
  | { kind: "text"; text: string };

import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, MODEL, parseJsonResponse } from "@/lib/anthropic";
import type {
  CvContent,
  GeneratedQuestion,
  JobResolution,
  JobSource,
  ScoredAnswer,
  SessionSummary,
  StarlKey,
} from "@/lib/types";
import { STARL_KEYS } from "@/lib/types";

const FETCH_FAILED = "FETCH_FAILED";

// JSON Schema fragments reused across structured-output calls.
const starlElementSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    present: { type: "boolean" },
    evidence: {
      type: "string",
      description: "A short quote/paraphrase from the answer, or empty string.",
    },
  },
  required: ["present", "evidence"],
};

/**
 * Run a prompt that uses Claude's server-side web tools, looping over
 * `pause_turn` until the model produces its final text.
 */
async function runWebToolText(prompt: string): Promise<string> {
  const client = getAnthropic();
  // Server-side web tools (GA). Cast keeps us resilient to SDK type drift.
  const tools = [
    { type: "web_search_20260209", name: "web_search" },
    { type: "web_fetch_20260209", name: "web_fetch" },
  ] as unknown as Anthropic.Messages.ToolUnion[];

  let messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }];

  for (let i = 0; i < 6; i++) {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      tools,
      messages,
    });

    if (resp.stop_reason === "pause_turn") {
      messages = [...messages, { role: "assistant", content: resp.content }];
      continue;
    }

    return resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
  }
  throw new Error("Job research took too long. Please paste the job description instead.");
}

/** Resolve the target job into usable job-description text. */
export async function resolveJobDescription(
  source: JobSource,
  value: string,
): Promise<JobResolution> {
  if (source === "paste") {
    return { jobTitle: "", jobDescription: value.trim() };
  }

  if (source === "link") {
    const text = await runWebToolText(
      `Use the web_fetch tool to retrieve the job posting at this URL:\n${value}\n\n` +
        `Then extract and return ONLY the role's job description and key requirements ` +
        `(responsibilities, required skills, seniority) as plain text. ` +
        `If the page cannot be accessed or has no job posting, reply with exactly: ${FETCH_FAILED}`,
    );
    if (text.includes(FETCH_FAILED) || text.length < 40) {
      return {
        jobTitle: "",
        jobDescription: "",
        fetchNote:
          "We couldn't read that link automatically (many job sites block this). Please paste the job description text instead.",
      };
    }
    return { jobTitle: "", jobDescription: text };
  }

  // source === "title"
  const text = await runWebToolText(
    `Use the web_search tool to research the role titled "${value}". ` +
      `Produce a realistic, representative job description and key requirements for this role ` +
      `(typical responsibilities, required skills, and seniority) as plain text. ` +
      `This will be used as a knowledge base to prepare someone for interviews for this role.`,
  );
  return { jobTitle: value.trim(), jobDescription: text };
}

function cvContentBlocks(cv: CvContent): Anthropic.ContentBlockParam[] {
  if (cv.kind === "pdf") {
    return [
      {
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: cv.base64,
        },
      },
    ];
  }
  return [{ type: "text", text: `Here is the candidate's CV:\n\n${cv.text}` }];
}

/**
 * Analyse the CV against the job and generate `numQuestions` likely
 * behavioural/situational interview questions, each tagged with the
 * competency it probes. Also returns a canonical job title.
 */
export async function generateQuestions(opts: {
  cv: CvContent;
  jobDescription: string;
  providedTitle: string;
  numQuestions: number;
}): Promise<{ jobTitle: string; questions: GeneratedQuestion[] }> {
  const client = getAnthropic();

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      job_title: {
        type: "string",
        description: "The canonical job title being applied for.",
      },
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            prompt: { type: "string" },
            target_competency: {
              type: "string",
              description: "The behaviour/skill this question probes.",
            },
          },
          required: ["prompt", "target_competency"],
        },
      },
    },
    required: ["job_title", "questions"],
  };

  const instructions =
    `You are an expert interview coach. You are given a candidate's CV and a target ` +
    `job description.\n\n` +
    `TARGET JOB DESCRIPTION:\n${opts.jobDescription}\n\n` +
    (opts.providedTitle ? `STATED JOB TITLE: ${opts.providedTitle}\n\n` : "") +
    `Tasks:\n` +
    `1. Identify which competencies the role demands and where the CV does or does NOT ` +
    `demonstrate STAR-L evidence (Situation, Task, Action, Result, Learning).\n` +
    `2. Generate exactly ${opts.numQuestions} behavioural/situational interview questions ` +
    `this candidate is likely to face for this role. Prioritise areas where the CV is ` +
    `thin or where the role is demanding. Phrase each as an interviewer would ask it.\n` +
    `3. Set job_title to the canonical title for this role.\n\n` +
    `Return the result as JSON matching the provided schema.`;

  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    thinking: { type: "adaptive" },
    output_config: { format: { type: "json_schema", schema } },
    messages: [
      {
        role: "user",
        content: [...cvContentBlocks(opts.cv), { type: "text", text: instructions }],
      },
    ],
  });

  const parsed = parseJsonResponse<{
    job_title: string;
    questions: GeneratedQuestion[];
  }>(resp.content);

  return {
    jobTitle: parsed.job_title || opts.providedTitle || "this role",
    questions: parsed.questions.slice(0, opts.numQuestions),
  };
}

/** Score a single answer against the STAR-L framework. */
export async function scoreAnswer(opts: {
  jobTitle: string;
  question: string;
  targetCompetency: string;
  transcript: string;
}): Promise<ScoredAnswer> {
  const client = getAnthropic();

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      scores: {
        type: "object",
        additionalProperties: false,
        properties: {
          situation: starlElementSchema,
          task: starlElementSchema,
          action: starlElementSchema,
          result: starlElementSchema,
          learning: starlElementSchema,
        },
        required: ["situation", "task", "action", "result", "learning"],
      },
      used_data_or_stats: { type: "boolean" },
      score_total: {
        type: "integer",
        description: "Overall quality of the answer, 0 to 10.",
      },
      missing: {
        type: "array",
        items: { type: "string", enum: STARL_KEYS },
        description: "Which STAR-L elements were absent or too weak.",
      },
      feedback: {
        type: "string",
        description: "2–4 sentences of specific, encouraging coaching.",
      },
      example_answer: {
        type: "string",
        description:
          "A model answer to this exact question that includes all five STAR-L elements and at least one concrete metric.",
      },
    },
    required: [
      "scores",
      "used_data_or_stats",
      "score_total",
      "missing",
      "feedback",
      "example_answer",
    ],
  };

  const prompt =
    `You are an expert interview coach scoring a candidate's spoken answer for the role of ` +
    `"${opts.jobTitle}".\n\n` +
    `QUESTION (probing: ${opts.targetCompetency}):\n${opts.question}\n\n` +
    `CANDIDATE'S ANSWER (transcribed from speech, so ignore minor transcription errors):\n` +
    `${opts.transcript}\n\n` +
    `Assess the answer against STAR-L:\n` +
    `- Situation: did they set the context?\n` +
    `- Task: did they explain their responsibility/goal?\n` +
    `- Action: did they describe what THEY specifically did?\n` +
    `- Result: did they state the outcome?\n` +
    `- Learning: did they reflect on what they learned/would do differently?\n\n` +
    `For each element, set present true/false and give brief evidence (a short quote or "").\n` +
    `Set used_data_or_stats true only if they cited concrete numbers/metrics.\n` +
    `List any missing/weak elements. Give a score from 0–10. Write warm, specific feedback. ` +
    `Always provide a strong example_answer that demonstrates every STAR-L element and includes a metric.\n\n` +
    `Return JSON matching the schema.`;

  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    thinking: { type: "adaptive" },
    output_config: { format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: prompt }],
  });

  return parseJsonResponse<ScoredAnswer>(resp.content);
}

/** Produce the overall session rating and pattern analysis. */
export async function summarizeSession(opts: {
  jobTitle: string;
  answers: {
    question: string;
    scores: Record<StarlKey, { present: boolean }>;
    score_total: number;
    used_data_stats: boolean;
  }[];
}): Promise<SessionSummary> {
  const client = getAnthropic();

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      overall_rating: {
        type: "integer",
        description: "Overall interview readiness, 0 to 100.",
      },
      headline: { type: "string", description: "One encouraging sentence." },
      strengths: { type: "array", items: { type: "string" } },
      improvements: { type: "array", items: { type: "string" } },
      pattern_analysis: {
        type: "string",
        description:
          "Cross-answer patterns, e.g. consistently strong Situations but rarely a Learning.",
      },
      data_stats_note: {
        type: "string",
        description: "Coaching on using concrete data/metrics.",
      },
      encouragement: { type: "string" },
    },
    required: [
      "overall_rating",
      "headline",
      "strengths",
      "improvements",
      "pattern_analysis",
      "data_stats_note",
      "encouragement",
    ],
  };

  const breakdown = opts.answers
    .map((a, i) => {
      const hit = STARL_KEYS.filter((k) => a.scores[k]?.present).join(", ") || "none";
      return `Q${i + 1} (score ${a.score_total}/10, data used: ${a.used_data_stats}): hit [${hit}] — ${a.question}`;
    })
    .join("\n");

  const prompt =
    `You are an interview coach summarising a full mock-interview session for the role of ` +
    `"${opts.jobTitle}". Here is how the candidate did across ${opts.answers.length} answers:\n\n` +
    `${breakdown}\n\n` +
    `Give an overall readiness rating (0–100), a warm headline, concrete strengths and ` +
    `improvements, and a pattern_analysis that calls out cross-answer habits (e.g. "you set ` +
    `the scene well but rarely state results or what you learned"). Include a data_stats_note ` +
    `about quantifying impact, and end with genuine encouragement. Return JSON matching the schema.`;

  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 6000,
    thinking: { type: "adaptive" },
    output_config: { format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: prompt }],
  });

  return parseJsonResponse<SessionSummary>(resp.content);
}

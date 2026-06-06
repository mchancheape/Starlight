import Anthropic from "@anthropic-ai/sdk";

/**
 * The coaching brain. Opus 4.8 is the most capable model for the nuanced
 * judgement Starlight needs (STAR-L detection, example answers). If cost ever
 * needs trimming, the scoring call can be moved to "claude-sonnet-4-6".
 */
export const MODEL = "claude-opus-4-8";

let client: Anthropic | null = null;

export function getAnthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local — see SETUP.md.",
    );
  }
  if (!client) client = new Anthropic();
  return client;
}

/**
 * Pull the first text block out of a Messages response and JSON.parse it.
 * Used with structured outputs (output_config.format), which guarantee the
 * first text block is valid JSON matching the supplied schema.
 */
export function parseJsonResponse<T>(content: Anthropic.ContentBlock[]): T {
  const text = content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  if (!text) {
    throw new Error("The model returned an empty response.");
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("The model did not return valid JSON.");
  }
}

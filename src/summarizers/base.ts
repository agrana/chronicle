import { DiffPack, SummaryResult } from "../types";
import { countDiffLines } from "../diff";

const SUMMARY_MAX = 201;
const FOCUS_MIN = 3;
const FOCUS_MAX = 6;
const KEYWORDS_MIN = 5;
const KEYWORDS_MAX = 12;

export function buildPromptPayload(diffPack: DiffPack) {
  return {
    schema: {
      summary: "string",
      focus: "string[]",
      anchor: "string|null",
      keywords: "string[]",
      confidence: "low|medium|high",
    },
    note: {
      path: diffPack.path,
      title: diffPack.title,
      headings: diffPack.headings,
    },
    diff: diffPack.unifiedDiff,
    constraints: {
      summaryMaxChars: SUMMARY_MAX,
      focusCount: `${FOCUS_MIN}-${FOCUS_MAX}`,
      keywordsCount: `${KEYWORDS_MIN}-${KEYWORDS_MAX}`,
    },
  };
}

export function parseSummaryResult(raw: string): SummaryResult | null {
  try {
    const parsed = JSON.parse(raw) as SummaryResult;
    if (!parsed || typeof parsed.summary !== "string") {
      return null;
    }
    if (!Array.isArray(parsed.focus) || !Array.isArray(parsed.keywords)) {
      return null;
    }
    if (parsed.anchor !== null && typeof parsed.anchor !== "string") {
      return null;
    }
    if (!/^(low|medium|high)$/.test(parsed.confidence)) {
      return null;
    }
    return {
      summary: parsed.summary.trim().slice(0, SUMMARY_MAX),
      focus: parsed.focus.slice(0, FOCUS_MAX),
      anchor: parsed.anchor ? parsed.anchor.trim() : null,
      keywords: parsed.keywords.slice(0, KEYWORDS_MAX),
      confidence: parsed.confidence,
    };
  } catch {
    return null;
  }
}

export function buildFallbackSummary(diffPack: DiffPack): SummaryResult {
  const headings = diffPack.headings.slice(0, FOCUS_MAX);
  const { added, removed } = countDiffLines(diffPack.unifiedDiff);
  const summary = `Updated ${diffPack.title} with ${added} additions and ${removed} removals.`.slice(
    0,
    SUMMARY_MAX
  );
  const focus = headings.length >= FOCUS_MIN ? headings : headings.concat(["General updates"]).slice(0, FOCUS_MAX);
  const keywords = Array.from(
    new Set(
      diffPack.unifiedDiff
        .split(/\W+/)
        .filter((token) => token.length > 3)
        .slice(0, KEYWORDS_MAX)
    )
  );

  return {
    summary,
    focus,
    anchor: headings[0] ?? null,
    keywords,
    confidence: "low",
  };
}

export function buildSystemPrompt(): string {
  return (
    "You are a changelog assistant for Obsidian notes. " +
    "Given headings and a unified diff, produce a concise, specific summary of what changed " +
    "in less than 201 characters. Return ONLY valid JSON matching the schema. No markdown. " +
    "No extra keys."
  );
}

export function buildUserPrompt(diffPack: DiffPack): string {
  const payload = buildPromptPayload(diffPack);
  return JSON.stringify(payload, null, 2);
}

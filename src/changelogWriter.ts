import { TFile, Vault } from "obsidian";
import { ChangelogEntryMeta, EntryLocation, SummaryResult } from "./types";
import { createId, formatDate, formatTime } from "./utils";

interface WriterOptions {
  changelogPath: string;
  alwaysRefreshTimestamp: boolean;
  dryRun: boolean;
}

export interface UpdateDecision {
  updateExisting: boolean;
  existingEntry?: EntryLocation | null;
}

export class ChangelogWriter {
  private vault: Vault;
  private options: WriterOptions;

  constructor(vault: Vault, options: WriterOptions) {
    this.vault = vault;
    this.options = options;
  }

  setOptions(options: WriterOptions) {
    this.options = options;
  }

  async ensureChangelog(): Promise<TFile> {
    const existing = this.vault.getAbstractFileByPath(this.options.changelogPath);
    if (existing instanceof TFile) {
      return existing;
    }

    if (this.options.dryRun) {
      throw new Error("Dry run enabled; chronicle file does not exist.");
    }

    await this.vault.create(this.options.changelogPath, "# Chronicle\n");
    const created = this.vault.getAbstractFileByPath(this.options.changelogPath);
    if (!(created instanceof TFile)) {
      throw new Error("Failed to create chronicle file.");
    }
    return created;
  }

  async findLastEntryForPath(path: string): Promise<EntryLocation | null> {
    const file = this.vault.getAbstractFileByPath(this.options.changelogPath);
    if (!(file instanceof TFile)) {
      return null;
    }
    const content = await this.vault.read(file);
    return findLastEntryForPathInContent(content, path);
  }

  async writeEntry(file: TFile, summary: SummaryResult, decision: UpdateDecision): Promise<void> {
    const changelog = await this.ensureChangelog();
    const content = await this.vault.read(changelog);
    const now = new Date();

    const entryMeta: ChangelogEntryMeta = {
      path: file.path,
      id: decision.existingEntry?.meta.id ?? createId(),
      ts: decision.existingEntry?.meta.ts ?? now.toISOString(),
    };

    const timestampDate = decision.existingEntry?.meta.ts
      ? new Date(decision.existingEntry.meta.ts)
      : now;

    const timestamp = this.options.alwaysRefreshTimestamp ? now : timestampDate;

    if (decision.updateExisting && decision.existingEntry) {
      const updatedEntry = buildEntry({
        timestamp,
        meta: {
          ...entryMeta,
          ts: this.options.alwaysRefreshTimestamp ? now.toISOString() : entryMeta.ts,
        },
        summary,
      });

      const updated = replaceEntryInContent(
        content,
        decision.existingEntry,
        updatedEntry
      );

      if (!this.options.dryRun) {
        await this.vault.modify(changelog, updated);
      }
      return;
    }

    const entry = buildEntry({
      timestamp: now,
      meta: entryMeta,
      summary,
    });

    const updatedContent = appendEntry(content, entry, timestamp);
    if (!this.options.dryRun) {
      await this.vault.modify(changelog, updatedContent);
    }
  }
}

const SUMMARY_MAX_CHARS = 200;
const KEYWORDS_MAX = 3;

function truncateSummary(text: string, maxChars: number): string {
  const t = text.trim();
  if (t.length <= maxChars) return t;
  return t.slice(0, maxChars);
}

function formatKeywordTags(keywords: string[], maxCount: number): string {
  const taken = keywords.slice(0, maxCount);
  const tags: string[] = [];
  for (const kw of taken) {
    const s = kw
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
    if (s.length > 0) tags.push(`#${s}`);
  }
  return tags.length > 0 ? " " + tags.join(" ") : "";
}

export function buildEntry(options: {
  timestamp: Date;
  meta: ChangelogEntryMeta;
  summary: SummaryResult;
}): string[] {
  const { timestamp, meta, summary } = options;
  const time = formatTime(timestamp);
  const link = `[[${meta.path.replace(/\.md$/i, "")}]]`;
  const text = truncateSummary(summary.summary, SUMMARY_MAX_CHARS);
  const tags = formatKeywordTags(summary.keywords, KEYWORDS_MAX);

  return [
    `- ${time} — ${link} — ${text}${tags}`,
    `  <!-- ocl:path="${meta.path}" ocl:id="${meta.id}" ocl:ts="${meta.ts}" -->`,
    "",
  ];
}

export function appendEntry(content: string, entryLines: string[], timestamp: Date): string {
  const date = formatDate(timestamp);
  const lines = content.split("\n");
  const dateHeading = `## ${date}`;
  const index = lines.findIndex((line) => line.trim() === dateHeading);

  if (index === -1) {
    const separator = lines[lines.length - 1]?.trim() === "" ? [] : [""];
    return [...lines, ...separator, dateHeading, ...entryLines].join("\n");
  }

  let insertAt = index + 1;
  while (insertAt < lines.length && lines[insertAt].trim() !== "" && !lines[insertAt].startsWith("## ")) {
    insertAt += 1;
  }

  return [...lines.slice(0, insertAt), ...entryLines, ...lines.slice(insertAt)].join("\n");
}

export function findLastEntryForPathInContent(content: string, path: string): EntryLocation | null {
  const lines = content.split("\n");
  const markerRegex = new RegExp(`<!-- ocl:path="${escapeRegExp(path)}" ocl:id="([^"]+)" ocl:ts="([^"]+)" -->`);

  let lastMatchIndex: number | null = null;
  let lastMatchMeta: ChangelogEntryMeta | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const match = markerRegex.exec(lines[i]);
    if (match) {
      lastMatchIndex = i;
      lastMatchMeta = {
        path,
        id: match[1],
        ts: match[2],
      };
    }
  }

  if (lastMatchIndex === null || !lastMatchMeta) {
    return null;
  }

  let startLine = lastMatchIndex;
  while (startLine >= 0 && !lines[startLine].startsWith("- ")) {
    startLine -= 1;
  }

  if (startLine < 0) {
    return null;
  }

  let dateHeadingIndex: number | null = null;
  for (let i = startLine; i >= 0; i -= 1) {
    if (lines[i].startsWith("## ")) {
      dateHeadingIndex = i;
      break;
    }
  }

  return {
    startLine,
    endLine: lastMatchIndex,
    meta: lastMatchMeta,
    timestampLine: lines[startLine],
    dateHeadingIndex,
  };
}

export function replaceEntryInContent(content: string, entry: EntryLocation, newEntryLines: string[]): string {
  const lines = content.split("\n");
  const before = lines.slice(0, entry.startLine);
  const after = lines.slice(entry.endLine + 1);
  return [...before, ...newEntryLines, ...after].join("\n");
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

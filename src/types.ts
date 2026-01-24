export type Confidence = "low" | "medium" | "high";

export interface SummaryResult {
  summary: string;
  focus: string[];
  anchor: string | null;
  keywords: string[];
  confidence: Confidence;
}

export interface DiffPack {
  path: string;
  title: string;
  headings: string[];
  unifiedDiff: string;
  createdAtIso: string;
}

export interface Summarizer {
  summarize(diffPack: DiffPack): Promise<SummaryResult>;
}

export type LogLevel = "error" | "info" | "debug";

export interface SnapshotEntry {
  content: string;
  lastLoggedAt?: string;
}

export interface SnapshotData {
  snapshots: Record<string, SnapshotEntry>;
}

export interface DiffOptions {
  contextLines: number;
  maxDiffChars: number;
  stripFrontmatter: boolean;
  stripCodeBlocks: boolean;
}

export interface RedactionOptions {
  enableRedaction: boolean;
  customRedactionRegexes: string[];
}

export type ProviderType = "openai_compatible" | "ollama";

export interface ProviderSettings {
  providerType: ProviderType;
  openai: {
    baseUrl: string;
    apiKey: string;
    model: string;
  };
  ollama: {
    baseUrl: string;
    model: string;
  };
}

export interface ChangelogEntryMeta {
  path: string;
  id: string;
  ts: string;
}

export interface EntryLocation {
  startLine: number;
  endLine: number;
  meta: ChangelogEntryMeta;
  timestampLine: string;
  dateHeadingIndex: number | null;
}

export interface PluginSettings {
  enabled: boolean;
  changelogPath: string;
  debounceMs: number;
  minIntervalMs: number;
  activeEditWindowMs: number;
  ignorePatterns: string[];
  diff: DiffOptions;
  redaction: RedactionOptions;
  provider: ProviderSettings;
  logLevel: LogLevel;
  dryRun: boolean;
  alwaysRefreshTimestamp: boolean;
}

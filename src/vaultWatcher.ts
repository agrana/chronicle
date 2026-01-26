import { TFile, Vault } from "obsidian";
import { DiffPack, PluginSettings, SummaryResult } from "./types";
import { buildDiffPack } from "./diff";
import { redactDiffPack } from "./redaction";
import { SnapshotStore } from "./snapshotStore";
import { ChangelogWriter } from "./changelogWriter";
import { createLogger, isoNow, shouldIgnorePath } from "./utils";

interface WatcherOptions {
  vault: Vault;
  settings: PluginSettings;
  snapshotStore: SnapshotStore;
  changelogWriter: ChangelogWriter;
  summarizer: { summarize(diffPack: DiffPack): Promise<SummaryResult> };
  onSnapshotUpdate: () => Promise<void>;
}

export class VaultWatcher {
  private vault: Vault;
  private settings: PluginSettings;
  private snapshotStore: SnapshotStore;
  private changelogWriter: ChangelogWriter;
  private summarizer: { summarize(diffPack: DiffPack): Promise<SummaryResult> };
  private onSnapshotUpdate: () => Promise<void>;
  private debounceTimers = new Map<string, number>();
  private logger: ReturnType<typeof createLogger>;

  constructor(options: WatcherOptions) {
    this.vault = options.vault;
    this.settings = options.settings;
    this.snapshotStore = options.snapshotStore;
    this.changelogWriter = options.changelogWriter;
    this.summarizer = options.summarizer;
    this.onSnapshotUpdate = options.onSnapshotUpdate;
    this.logger = createLogger(this.settings.logLevel);
  }

  setSettings(settings: PluginSettings) {
    this.settings = settings;
    this.logger = createLogger(this.settings.logLevel);
  }

  setSummarizer(summarizer: { summarize(diffPack: DiffPack): Promise<SummaryResult> }) {
    this.summarizer = summarizer;
  }

  schedule(file: TFile) {
    if (!this.settings.enabled) {
      return;
    }
    if (file.extension !== "md") {
      return;
    }
    if (shouldIgnorePath(file.path, this.settings.ignorePatterns)) {
      return;
    }
    if (file.path === this.settings.changelogPath) {
      return;
    }

    const existing = this.debounceTimers.get(file.path);
    if (existing) {
      window.clearTimeout(existing);
    }

    const timer = window.setTimeout(() => {
      void this.processFileChange(file, false);
      this.debounceTimers.delete(file.path);
    }, this.settings.debounceMs);

    this.debounceTimers.set(file.path, timer);
  }

  async processFileChange(file: TFile, force: boolean): Promise<void> {
    if (!this.settings.enabled && !force) {
      return;
    }
    if (file.extension !== "md") {
      return;
    }
    if (shouldIgnorePath(file.path, this.settings.ignorePatterns)) {
      return;
    }
    if (file.path === this.settings.changelogPath) {
      return;
    }

    const snapshot = this.snapshotStore.getSnapshot(file.path);
    const now = new Date();
    const lastLoggedAt = snapshot?.lastLoggedAt ? new Date(snapshot.lastLoggedAt) : null;

    const content = await this.vault.read(file);
    const diffPack = buildDiffPack({
      path: file.path,
      previousContent: snapshot?.content ?? null,
      currentContent: content,
      diffOptions: this.settings.diff,
      createdAtIso: isoNow(),
    });

    if (!diffPack.unifiedDiff.trim()) {
      this.logger.debug("No diff content for %s", file.path);
      return;
    }

    const redacted = redactDiffPack(diffPack, this.settings.redaction);

    const existingEntry = await this.changelogWriter.findLastEntryForPath(file.path);
    const activeWindow = existingEntry
      ? now.getTime() - new Date(existingEntry.meta.ts).getTime() <= this.settings.activeEditWindowMs
      : false;

    const withinMinInterval =
      lastLoggedAt !== null
        ? now.getTime() - lastLoggedAt.getTime() < this.settings.minIntervalMs
        : false;

    if (withinMinInterval && !activeWindow && !force) {
      this.logger.debug("Skipping %s due to minimum interval.", file.path);
      return;
    }

    if (activeWindow && this.settings.alwaysRefreshTimestamp) {
      this.snapshotStore.setSnapshot(file.path, {
        content,
        lastLoggedAt: now.toISOString(),
      });
      await this.onSnapshotUpdate();
      return;
    }

    const summary = await this.summarizer.summarize(redacted);

    await this.changelogWriter.writeEntry(file, summary, {
      updateExisting: activeWindow,
      existingEntry,
    });

    this.snapshotStore.setSnapshot(file.path, {
      content,
      lastLoggedAt: now.toISOString(),
    });
    await this.onSnapshotUpdate();
  }

  async rebuildSnapshot(file: TFile) {
    const content = await this.vault.read(file);
    this.snapshotStore.resetSnapshot(file.path, content);
    await this.onSnapshotUpdate();
  }
}

import { Notice, Plugin, TFile, requestUrl } from "obsidian";
import { ChronicleSettingTab, DEFAULT_SETTINGS } from "./settings";
import { PluginSettings } from "./types";
import { SnapshotStore } from "./snapshotStore";
import { VaultWatcher } from "./vaultWatcher";
import { ChangelogWriter } from "./changelogWriter";
import { OpenAiCompatibleSummarizer } from "./summarizers/openaiCompatible";
import { OllamaSummarizer } from "./summarizers/ollama";
import { createLogger } from "./utils";

export default class ChroniclePlugin extends Plugin {
  private settings: PluginSettings = DEFAULT_SETTINGS;
  private snapshotStore = new SnapshotStore();
  private watcher?: VaultWatcher;
  private writer?: ChangelogWriter;
  private logger = createLogger("info");
  private settingsTab?: ChronicleSettingTab;

  async onload() {
    await this.loadSettings();
    this.logger = createLogger(this.settings.logLevel);

    this.writer = new ChangelogWriter(this.app.vault, {
      changelogPath: this.settings.changelogPath,
      alwaysRefreshTimestamp: this.settings.alwaysRefreshTimestamp,
      dryRun: this.settings.dryRun,
    });

    this.watcher = new VaultWatcher({
      vault: this.app.vault,
      settings: this.settings,
      snapshotStore: this.snapshotStore,
      changelogWriter: this.writer,
      summarizer: this.createSummarizer(),
      onSnapshotUpdate: async () => {
        await this.persistSnapshots();
      },
    });

    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof TFile) {
          this.watcher?.schedule(file);
        }
      })
    );

    this.addCommands();

    this.settingsTab = new ChronicleSettingTab(this.app, this, this.settings, async (settings) => {
      await this.saveSettings(settings);
    });
    this.addSettingTab(this.settingsTab);
  }

  onunload() {
    this.logger.info("Plugin unloaded");
  }

  private addCommands() {
    this.addCommand({
      id: "open-chronicle",
      name: "Open chronicle",
      callback: async () => {
        const file = this.app.vault.getAbstractFileByPath(this.settings.changelogPath);
        if (file instanceof TFile) {
          await this.app.workspace.getLeaf(true).openFile(file);
        } else {
          new Notice("Chronicle file not found.");
        }
      },
    });

    this.addCommand({
      id: "toggle-auto-chronicle",
      name: "Toggle auto-chronicle",
      callback: async () => {
        this.settings.enabled = !this.settings.enabled;
        await this.saveSettings(this.settings);
        new Notice(`Auto chronicle ${this.settings.enabled ? "enabled" : "disabled"}.`);
      },
    });

    this.addCommand({
      id: "summarize-last-change-now",
      name: "Summarize last change now",
      callback: async () => {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
          new Notice("No active file.");
          return;
        }
        await this.watcher?.processFileChange(file, true);
      },
    });

    this.addCommand({
      id: "rebuild-snapshot-current-file",
      name: "Rebuild snapshot for current file",
      callback: async () => {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
          new Notice("No active file.");
          return;
        }
        await this.watcher?.rebuildSnapshot(file);
        new Notice("Snapshot rebuilt for current file.");
      },
    });

    this.addCommand({
      id: "test-openai-connection",
      name: "Test OpenAI connection",
      callback: async () => {
        await this.testOpenAiConnection();
      },
    });
  }

  private createSummarizer() {
    if (this.settings.provider.providerType === "ollama") {
      return new OllamaSummarizer({
        baseUrl: this.settings.provider.ollama.baseUrl,
        model: this.settings.provider.ollama.model,
      });
    }
    return new OpenAiCompatibleSummarizer({
      baseUrl: this.settings.provider.openai.baseUrl,
      apiKey: this.settings.provider.openai.apiKey,
      model: this.settings.provider.openai.model,
    });
  }

  private async loadSettings() {
    const data = (await this.loadData()) ?? {};
    this.settings = mergeSettings(DEFAULT_SETTINGS, data);
    this.snapshotStore = new SnapshotStore(data.snapshots ? { snapshots: data.snapshots } : undefined);
  }

  private async saveSettings(settings: PluginSettings) {
    this.settings = settings;
    this.logger = createLogger(this.settings.logLevel);

    this.writer?.setOptions({
      changelogPath: this.settings.changelogPath,
      alwaysRefreshTimestamp: this.settings.alwaysRefreshTimestamp,
      dryRun: this.settings.dryRun,
    });
    this.watcher?.setSettings(this.settings);
    this.watcher?.setSummarizer(this.createSummarizer());
    this.settingsTab?.setSettings(this.settings);

    await this.persistSnapshots();
  }

  private async persistSnapshots() {
    await this.saveData({
      ...this.settings,
      snapshots: this.snapshotStore.getData().snapshots,
    });
  }

  private async testOpenAiConnection() {
    if (this.settings.provider.providerType !== "openai_compatible") {
      new Notice("OpenAI provider is not selected.");
      return;
    }

    const { baseUrl, apiKey, model } = this.settings.provider.openai;
    const trimmedBaseUrl = baseUrl.trim();
    if (!trimmedBaseUrl) {
      new Notice("OpenAI base URL is empty.");
      return;
    }
    if (!apiKey.trim()) {
      new Notice("OpenAI API key is empty.");
      return;
    }

    const url = `${trimmedBaseUrl.replace(/\/$/, "")}/models`;
    try {
      const response = await requestUrl({
        url,
        method: "GET",
      });

      if (response.status >= 200 && response.status < 300) {
        this.logger.info("OpenAI connection OK", { status: response.status, url, model });
        new Notice("OpenAI connection OK.");
        return;
      }

      if (response.status === 401 || response.status === 403) {
        this.logger.info("OpenAI reachable; auth required", { status: response.status, url, model });
        new Notice("OpenAI reachable; auth required.");
        return;
      }

      const message =
        response.json?.error?.message ??
        response.text ??
        `HTTP ${response.status}`;
      this.logger.error("OpenAI connection failed", { status: response.status, url, model, message });
      new Notice(`OpenAI connection failed (${response.status}).`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error("OpenAI connection error", { url, model, message });
      new Notice("OpenAI connection error. Check the console.");
    }
  }
}

function mergeSettings(defaults: PluginSettings, data: Partial<PluginSettings>): PluginSettings {
  return {
    ...defaults,
    ...data,
    diff: { ...defaults.diff, ...data.diff },
    redaction: { ...defaults.redaction, ...data.redaction },
    provider: {
      ...defaults.provider,
      ...data.provider,
      openai: { ...defaults.provider.openai, ...data.provider?.openai },
      ollama: { ...defaults.provider.ollama, ...data.provider?.ollama },
    },
  };
}

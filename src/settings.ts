import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import { PluginSettings } from "./types";

export const DEFAULT_SETTINGS: PluginSettings = {
  enabled: true,
  changelogPath: "CHRONICLE.md",
  debounceMs: 15000,
  minIntervalMs: 300000,
  activeEditWindowMs: 600000,
  ignorePatterns: [".obsidian/", "CHRONICLE.md"],
  diff: {
    contextLines: 3,
    maxDiffChars: 12000,
    stripFrontmatter: true,
    stripCodeBlocks: false,
  },
  redaction: {
    enableRedaction: true,
    customRedactionRegexes: [],
  },
  provider: {
    providerType: "openai_compatible",
    openai: {
      baseUrl: "https://api.openai.com/v1",
      apiKey: "",
      model: "gpt-4.1-mini",
    },
    ollama: {
      baseUrl: "http://localhost:11434",
      model: "llama3.1",
    },
  },
  logLevel: "info",
  dryRun: false,
  alwaysRefreshTimestamp: false,
};

export class ChronicleSettingTab extends PluginSettingTab {
  private settings: PluginSettings;
  private onSave: (settings: PluginSettings) => Promise<void>;

  constructor(app: App, plugin: Plugin, settings: PluginSettings, onSave: (settings: PluginSettings) => Promise<void>) {
    super(app, plugin);
    this.settings = settings;
    this.onSave = onSave;
  }

  setSettings(settings: PluginSettings) {
    this.settings = settings;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Chronicle" });

    new Setting(containerEl)
      .setName("Enabled")
      .setDesc("Toggle automatic chronicle generation.")
      .addToggle((toggle) =>
        toggle.setValue(this.settings.enabled).onChange(async (value) => {
          this.settings.enabled = value;
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Chronicle path")
      .setDesc("Path to the chronicle file relative to vault root.")
      .addText((text) =>
        text.setValue(this.settings.changelogPath).onChange(async (value) => {
          this.settings.changelogPath = value.trim() || "CHRONICLE.md";
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Debounce (ms)")
      .setDesc("Wait this long after the last edit before logging a change.")
      .addText((text) =>
        text.setValue(String(this.settings.debounceMs)).onChange(async (value) => {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) {
            this.settings.debounceMs = parsed;
            await this.onSave(this.settings);
          }
        })
      );

    new Setting(containerEl)
      .setName("Minimum interval (ms)")
      .setDesc("Minimum time between new entries per note.")
      .addText((text) =>
        text.setValue(String(this.settings.minIntervalMs)).onChange(async (value) => {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) {
            this.settings.minIntervalMs = parsed;
            await this.onSave(this.settings);
          }
        })
      );

    new Setting(containerEl)
      .setName("Active edit window (ms)")
      .setDesc("Update the last entry if edits occur within this window.")
      .addText((text) =>
        text.setValue(String(this.settings.activeEditWindowMs)).onChange(async (value) => {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) {
            this.settings.activeEditWindowMs = parsed;
            await this.onSave(this.settings);
          }
        })
      );

    new Setting(containerEl)
      .setName("Always refresh timestamp")
      .setDesc("If enabled, updating entries also refreshes the timestamp.")
      .addToggle((toggle) =>
        toggle.setValue(this.settings.alwaysRefreshTimestamp).onChange(async (value) => {
          this.settings.alwaysRefreshTimestamp = value;
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Ignore patterns")
      .setDesc("Comma-separated substrings to ignore.")
      .addText((text) =>
        text
          .setValue(this.settings.ignorePatterns.join(", "))
          .onChange(async (value) => {
            this.settings.ignorePatterns = value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
            await this.onSave(this.settings);
          })
      );

    containerEl.createEl("h3", { text: "Diff" });

    new Setting(containerEl)
      .setName("Context lines")
      .setDesc("Number of diff context lines.")
      .addText((text) =>
        text.setValue(String(this.settings.diff.contextLines)).onChange(async (value) => {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) {
            this.settings.diff.contextLines = parsed;
            await this.onSave(this.settings);
          }
        })
      );

    new Setting(containerEl)
      .setName("Maximum diff characters")
      .setDesc("Maximum characters sent to the LLM.")
      .addText((text) =>
        text.setValue(String(this.settings.diff.maxDiffChars)).onChange(async (value) => {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) {
            this.settings.diff.maxDiffChars = parsed;
            await this.onSave(this.settings);
          }
        })
      );

    new Setting(containerEl)
      .setName("Strip frontmatter")
      .setDesc("Remove YAML frontmatter from the diff payload.")
      .addToggle((toggle) =>
        toggle.setValue(this.settings.diff.stripFrontmatter).onChange(async (value) => {
          this.settings.diff.stripFrontmatter = value;
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Strip code blocks")
      .setDesc("Remove fenced code blocks from the diff payload.")
      .addToggle((toggle) =>
        toggle.setValue(this.settings.diff.stripCodeBlocks).onChange(async (value) => {
          this.settings.diff.stripCodeBlocks = value;
          await this.onSave(this.settings);
        })
      );

    containerEl.createEl("h3", { text: "Redaction" });

    new Setting(containerEl)
      .setName("Enable redaction")
      .setDesc("Redact secrets before sending data to the LLM.")
      .addToggle((toggle) =>
        toggle.setValue(this.settings.redaction.enableRedaction).onChange(async (value) => {
          this.settings.redaction.enableRedaction = value;
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Custom redaction regexes")
      .setDesc("Comma-separated regex patterns for additional redaction.")
      .addText((text) =>
        text
          .setValue(this.settings.redaction.customRedactionRegexes.join(", "))
          .onChange(async (value) => {
            this.settings.redaction.customRedactionRegexes = value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
            await this.onSave(this.settings);
          })
      );

    containerEl.createEl("h3", { text: "Provider" });

    new Setting(containerEl)
      .setName("Provider type")
      .setDesc("Select the LLM provider.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("openai_compatible", "OpenAI Compatible")
          .addOption("ollama", "Ollama")
          .setValue(this.settings.provider.providerType)
          .onChange(async (value) => {
            this.settings.provider.providerType = value as PluginSettings["provider"]["providerType"];
            await this.onSave(this.settings);
          })
      );

    new Setting(containerEl)
      .setName("OpenAI base URL")
      .setDesc("Base URL for OpenAI-compatible APIs.")
      .addText((text) =>
        text.setValue(this.settings.provider.openai.baseUrl).onChange(async (value) => {
          this.settings.provider.openai.baseUrl = value.trim();
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("OpenAI API key")
      .setDesc("API key for OpenAI-compatible APIs.")
      .addText((text) => {
        text.inputEl.type = "password";
        text.inputEl.autocomplete = "off";
        text
          .setPlaceholder("sk-...")
          .setValue(this.settings.provider.openai.apiKey)
          .onChange(async (value) => {
            this.settings.provider.openai.apiKey = value;
            await this.onSave(this.settings);
          });
      });

    new Setting(containerEl)
      .setName("OpenAI model")
      .setDesc("Model name for OpenAI-compatible APIs.")
      .addText((text) =>
        text.setValue(this.settings.provider.openai.model).onChange(async (value) => {
          this.settings.provider.openai.model = value.trim();
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Ollama base URL")
      .setDesc("Base URL for the Ollama server.")
      .addText((text) =>
        text.setValue(this.settings.provider.ollama.baseUrl).onChange(async (value) => {
          this.settings.provider.ollama.baseUrl = value.trim();
          await this.onSave(this.settings);
        })
      );

    new Setting(containerEl)
      .setName("Ollama model")
      .setDesc("Model name for Ollama.")
      .addText((text) =>
        text.setValue(this.settings.provider.ollama.model).onChange(async (value) => {
          this.settings.provider.ollama.model = value.trim();
          await this.onSave(this.settings);
        })
      );

    containerEl.createEl("h3", { text: "Observability" });

    new Setting(containerEl)
      .setName("Log level")
      .setDesc("Control logging verbosity.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("error", "Error")
          .addOption("info", "Info")
          .addOption("debug", "Debug")
          .setValue(this.settings.logLevel)
          .onChange(async (value) => {
            this.settings.logLevel = value as PluginSettings["logLevel"];
            await this.onSave(this.settings);
          })
      );

    new Setting(containerEl)
      .setName("Dry run")
      .setDesc("If enabled, no chronicle entries are written.")
      .addToggle((toggle) =>
        toggle.setValue(this.settings.dryRun).onChange(async (value) => {
          this.settings.dryRun = value;
          await this.onSave(this.settings);
        })
      );
  }
}

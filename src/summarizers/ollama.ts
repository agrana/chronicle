import { requestUrl } from "obsidian";
import { DiffPack, SummaryResult } from "../types";
import { buildFallbackSummary, buildSystemPrompt, buildUserPrompt, parseSummaryResult } from "./base";

interface OllamaOptions {
  baseUrl: string;
  model: string;
}

export class OllamaSummarizer {
  private options: OllamaOptions;

  constructor(options: OllamaOptions) {
    this.options = options;
  }

  async summarize(diffPack: DiffPack): Promise<SummaryResult> {
    try {
      const url = `${this.options.baseUrl.replace(/\/$/, "")}/api/chat`;
      const response = await requestUrl({
        url,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.options.model,
          messages: [
            { role: "system", content: buildSystemPrompt() },
            { role: "user", content: buildUserPrompt(diffPack) },
          ],
          stream: false,
          options: { temperature: 0.2 },
        }),
      });

      const content = response.json?.message?.content;
      if (!content) {
        return buildFallbackSummary(diffPack);
      }

      const parsed = parseSummaryResult(content);
      return parsed ?? buildFallbackSummary(diffPack);
    } catch (error) {
      console.warn(\"[obsidian-change-log] Ollama summarizer failed\", error);
      return buildFallbackSummary(diffPack);
    }
  }
}

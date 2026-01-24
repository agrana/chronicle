import { requestUrl } from "obsidian";
import { DiffPack, SummaryResult } from "../types";
import { buildFallbackSummary, buildSystemPrompt, buildUserPrompt, parseSummaryResult } from "./base";

interface OpenAiOptions {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export class OpenAiCompatibleSummarizer {
  private options: OpenAiOptions;

  constructor(options: OpenAiOptions) {
    this.options = options;
  }

  async summarize(diffPack: DiffPack): Promise<SummaryResult> {
    try {
      const url = `${this.options.baseUrl.replace(/\/$/, "")}/chat/completions`;
      const response = await requestUrl({
        url,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.options.apiKey}`,
        },
        body: JSON.stringify({
          model: this.options.model,
          messages: [
            { role: "system", content: buildSystemPrompt() },
            { role: "user", content: buildUserPrompt(diffPack) },
          ],
          temperature: 0.2,
        }),
      });

      const content = response.json?.choices?.[0]?.message?.content;
      if (!content) {
        return buildFallbackSummary(diffPack);
      }

      const parsed = parseSummaryResult(content);
      return parsed ?? buildFallbackSummary(diffPack);
    } catch (error) {
      console.warn(\"[obsidian-change-log] OpenAI compatible summarizer failed\", error);
      return buildFallbackSummary(diffPack);
    }
  }
}

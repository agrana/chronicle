import { describe, expect, it } from "vitest";
import {
  appendEntry,
  buildEntry,
  findLastEntryForPathInContent,
  replaceEntryInContent,
} from "../src/changelogWriter";

const baseContent = [
  "# Changelog",
  "",
  "## 2024-05-20",
  "- 10:00 — [[notes/test]] — Initial summary",
  "  - Focus: Topic A",
  "  - Anchor: ## Intro",
  "  - Keywords: alpha, beta",
  "  <!-- ocl:path=\"notes/test.md\" ocl:id=\"123\" ocl:ts=\"2024-05-20T10:00:00.000Z\" -->",
  "",
].join("\n");

describe("changelogWriter", () => {
  it("finds last entry for path", () => {
    const entry = findLastEntryForPathInContent(baseContent, "notes/test.md");
    expect(entry).not.toBeNull();
    expect(entry?.meta.id).toBe("123");
  });

  it("replaces entry content", () => {
    const entry = findLastEntryForPathInContent(baseContent, "notes/test.md");
    expect(entry).not.toBeNull();

    const newEntry = buildEntry({
      timestamp: new Date("2024-05-20T10:00:00.000Z"),
      meta: { path: "notes/test.md", id: "123", ts: "2024-05-20T10:00:00.000Z" },
      summary: {
        summary: "Updated summary",
        focus: ["Topic B"],
        anchor: null,
        keywords: ["gamma"],
        confidence: "low",
      },
    });

    const updated = replaceEntryInContent(baseContent, entry!, newEntry);
    expect(updated).toContain("Updated summary");
    expect(updated).toContain("Topic B");
  });

  it("appends entries under date heading", () => {
    const entry = buildEntry({
      timestamp: new Date("2024-05-20T12:00:00.000Z"),
      meta: { path: "notes/another.md", id: "456", ts: "2024-05-20T12:00:00.000Z" },
      summary: {
        summary: "Another entry",
        focus: ["Topic"],
        anchor: null,
        keywords: ["keyword"],
        confidence: "low",
      },
    });

    const updated = appendEntry(baseContent, entry, new Date("2024-05-20T12:00:00.000Z"));
    expect(updated.indexOf("Another entry")).toBeGreaterThan(-1);
  });
});

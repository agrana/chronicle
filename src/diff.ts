import { DiffOptions, DiffPack } from "./types";
import { createTwoFilesPatch } from "diff";
import { extractHeadings, getBasename, stripCodeBlocks, stripFrontmatter } from "./utils";

export function buildDiffPack(options: {
  path: string;
  previousContent: string | null;
  currentContent: string;
  diffOptions: DiffOptions;
  createdAtIso: string;
}): DiffPack {
  const { path, previousContent, currentContent, diffOptions, createdAtIso } = options;
  const { stripFrontmatter: stripFm, stripCodeBlocks: stripCode } = diffOptions;

  let previous = previousContent ?? "";
  let current = currentContent;

  if (stripFm) {
    previous = stripFrontmatter(previous);
    current = stripFrontmatter(current);
  }
  if (stripCode) {
    previous = stripCodeBlocks(previous);
    current = stripCodeBlocks(current);
  }

  const diffText = createTwoFilesPatch(path, path, previous, current, "", "", {
    context: diffOptions.contextLines,
  });

  const truncated = truncateDiff(diffText, diffOptions.maxDiffChars);

  return {
    path,
    title: getBasename(path),
    headings: extractHeadings(current),
    unifiedDiff: truncated,
    createdAtIso,
  };
}

export function truncateDiff(diffText: string, maxChars: number): string {
  if (diffText.length <= maxChars) {
    return diffText;
  }

  const lines = diffText.split("\n");
  const hunkIndices = lines
    .map((line, index) => (line.startsWith("@@") ? index : -1))
    .filter((index) => index !== -1);

  if (hunkIndices.length === 0) {
    return diffText.slice(0, maxChars);
  }

  const headerEnd = hunkIndices[0];
  const headerLines = lines.slice(0, headerEnd);

  const selectedHunks: string[] = [];
  for (let i = hunkIndices.length - 1; i >= 0; i -= 1) {
    const start = hunkIndices[i];
    const end = i === hunkIndices.length - 1 ? lines.length : hunkIndices[i + 1];
    selectedHunks.unshift(lines.slice(start, end).join("\n"));
    const candidate = [...headerLines, ...selectedHunks].join("\n");
    if (candidate.length > maxChars) {
      selectedHunks.shift();
      break;
    }
  }

  let truncated = [...headerLines, ...selectedHunks].join("\n");
  if (truncated.length > maxChars) {
    truncated = truncated.slice(truncated.length - maxChars);
  }

  return truncated;
}

export function countDiffLines(diffText: string): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const line of diffText.split("\n")) {
    if (line.startsWith("+++") || line.startsWith("---") || line.startsWith("@@")) {
      continue;
    }
    if (line.startsWith("+")) {
      added += 1;
    } else if (line.startsWith("-")) {
      removed += 1;
    }
  }
  return { added, removed };
}

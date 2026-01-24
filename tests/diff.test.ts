import { describe, expect, it } from "vitest";
import { truncateDiff } from "../src/diff";

const sampleDiff = [
  "diff --git a/file.md b/file.md",
  "--- a/file.md",
  "+++ b/file.md",
  "@@ -1,3 +1,3 @@",
  "-old line 1",
  "+new line 1",
  "@@ -10,3 +10,3 @@",
  "-old line 2",
  "+new line 2",
  "@@ -20,3 +20,3 @@",
  "-old line 3",
  "+new line 3",
].join("\n");

describe("truncateDiff", () => {
  it("keeps header and last hunks within limit", () => {
    const truncated = truncateDiff(sampleDiff, 120);
    expect(truncated.length).toBeLessThanOrEqual(120);
    expect(truncated).toContain("diff --git");
    expect(truncated).toContain("@@ -20,3 +20,3 @@");
  });
});

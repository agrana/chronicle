# Obsidian Change Log Specification (MVP)

## Goal

Automatically append or update entries in a vault-root changelog whenever a note changes. Each entry contains an LLM-generated summary derived from a diff, plus topics, anchor, and keywords for searchability.

## Functional requirements

- **Triggering & debouncing**
  - Listen to vault modify events.
  - Only process `.md` files.
  - Ignore `.obsidian/`, the changelog file, and user-configurable ignore patterns.
  - Debounce per file (default 15s).
  - Enforce minimum interval between new entries per file (default 5 minutes).
  - Update the last entry for the file if edits occur within the active edit window (default 10 minutes).

- **Snapshot & diff**
  - Persist per-file snapshots of last logged content in `data.json`.
  - Compute unified diffs against the snapshot.
  - On first sight, treat as initial content.

- **Diff pack**
  - Include path, title, headings list (up to 50), unified diff, created timestamp.
  - Apply size limits and truncation (default 12,000 chars).
  - Optional stripping of frontmatter and code blocks.

- **Redaction**
  - Redact common secrets (private keys, AWS keys, long tokens, credentialed URLs).
  - Support user-supplied regex patterns.
  - Replace matches with `REDACTED:"type"`.

- **LLM summarization**
  - Pluggable providers: OpenAI-compatible HTTP and Ollama.
  - Output strict JSON with summary, focus, anchor, keywords, confidence.
  - Fallback heuristic summary if parsing fails.

- **Changelog formatting**
  - Create the changelog file if missing (`# Changelog`).
  - Group entries by date with timestamps.
  - Include Obsidian links and hidden markers for updates.

- **Commands**
  - Open changelog.
  - Toggle auto-changelog.
  - Summarize last change now.
  - Rebuild snapshot for current file.

## Modules

```
/src
  main.ts
  settings.ts
  types.ts
  vaultWatcher.ts
  snapshotStore.ts
  diff.ts
  redaction.ts
  summarizers/
    base.ts
    openaiCompatible.ts
    ollama.ts
  changelogWriter.ts
  utils.ts
```

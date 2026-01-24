# Obsidian Change Log

An Obsidian plugin that appends (or updates) entries in a vault-root `CHANGELOG.md` when notes change. Each entry includes an LLM-generated summary based on the diff so you can answer:

- “I remember writing about _X_… but in which note did I do it?”
- “What was I working on on a date?”
- “When did I save that article?”

## What it does

- Watches Markdown note edits and debounces events to avoid per-keystroke noise.
- Builds a redacted diff pack (headings + unified diff) and sends it to an LLM.
- Writes a changelog entry grouped by date and tagged with hidden markers so entries can be updated within an active edit window.

## Install (dev build)

1. Clone this repository into your vault’s `.obsidian/plugins/obsidian-change-log` folder.
2. Run `npm install` and `npm run build`.
3. Enable **Obsidian Change Log** in Obsidian’s community plugins list.

## Settings overview

- **Enabled**: Turn auto-changelog on/off.
- **Changelog path**: Path to the changelog file (default `CHANGELOG.md`).
- **Debounce / Min interval / Active edit window**: Control update cadence.
- **Diff options**: Context lines, max chars, strip frontmatter/code blocks.
- **Redaction**: Enable redaction and custom regex patterns.
- **Provider**: OpenAI-compatible or Ollama, with configurable base URL and model.
- **Observability**: Log level and dry-run mode.

## Privacy & AI

- The plugin can redact common secrets (API keys, tokens, credentialed URLs) before sending diffs to any LLM provider.
- You can point the provider to a local Ollama instance for on-device inference.
- Use dry-run mode and logging controls to review what would be sent before enabling automatic summaries.

## Example entry

```
## 2024-05-19
- 14:32 — [[notes/meeting-notes]] — Captured new action items and clarified follow-up steps.
  - Focus: ## Action Items, ## Next Steps, ## Follow-ups
  - Anchor: ## Action Items
  - Keywords: launch, timeline, blockers, owners, follow-up
  <!-- ocl:path="notes/meeting-notes.md" ocl:id="UUID" ocl:ts="2024-05-19T14:32:00.000Z" -->
```

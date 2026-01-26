# Chronicle

An Obsidian plugin that adds entries in a vault-root `CHRONICLE.md` when notes change. 

Each entry includes an LLM-generated summary based on the diff so you can answer:

- “I remember writing about _X_… but in which note did I do it?”
- “What was I working on on a date? _X_..?”

## What it does

- Watches Markdown note edits (debounces events to avoid noise).
- Builds a diff pack (headings + unified diff) and sends it to an LLM Openai compatible or ollama.
- Writes a chronicle entry log grouped by date and tagged with hidden markers so entries can be updated within an active edit window.

## Install (dev build)

1. Clone this repository into your vault’s `.obsidian/plugins/` folder.
2. Change to the directory `cd chronicle` and run `npm install` and `npm run build`.
3. Enable **Chronicle** in Obsidian’s community plugins list.

## Settings overview

- **Enabled**: Turn auto-chronicle on/off.
- **Chronicle path**: Path to the chronicle file (default `CHRONICLE.md`).
- **Debounce / Minimum interval / Active edit window**: Control update cadence.
- **Diff options**: Context lines, maximum characters, strip frontmatter/code blocks.
- **Redaction**: Enable redaction and custom regex patterns.
- **Provider**: OpenAI-compatible or Ollama, with configurable base URL and model.
- **Observability**: Log level and dry-run mode.

## Privacy & AI

- The plugin can redact common secrets (API keys, tokens, credentialed URLs) before sending diffs to any LLM provider.
- You can point the provider to a local Ollama instance for on-device inference.

## Disclosures

- **Network use**: When the provider is set to OpenAI-compatible, the plugin sends redacted diffs to the configured API endpoint. When set to Ollama, requests go to your local Ollama server.
- **Account required**: OpenAI-compatible providers require an API key/account.
- **Data handling**: No telemetry is collected, and no data is sent anywhere unless a provider is enabled.
- **Ads**: No ads are shown.
- **Outside-vault access**: The plugin only reads and writes files inside your vault.

## Example entry

```
## 2024-05-19
- 14:32 — [[notes/meeting-notes]] — Captured new action items and clarified follow-up steps.
  - Focus: ## Action Items, ## Next Steps, ## Follow-ups
  - Anchor: ## Action Items
  - Keywords: launch, timeline, blockers, owners, follow-up
  <!-- ocl:path="notes/meeting-notes.md" ocl:id="UUID" ocl:ts="2024-05-19T14:32:00.000Z" -->
```

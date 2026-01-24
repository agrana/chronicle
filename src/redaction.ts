import { RedactionOptions } from "./types";

const PRIVATE_KEY_BLOCK =
  /-----BEGIN (?:[^-]+ )?PRIVATE KEY-----[\s\S]+?-----END (?:[^-]+ )?PRIVATE KEY-----/g;
const AWS_ACCESS_KEY = /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g;
const LONG_TOKEN = /\b[A-Za-z0-9+/_=-]{40,}\b/g;
const URL_WITH_CREDENTIALS = /https?:\/\/[^/\s]+:[^@\s]+@[^\s]+/g;

export function redactText(text: string, options: RedactionOptions): string {
  if (!options.enableRedaction) {
    return text;
  }

  let redacted = text;

  redacted = redacted.replace(PRIVATE_KEY_BLOCK, 'REDACTED:"private-key"');
  redacted = redacted.replace(AWS_ACCESS_KEY, 'REDACTED:"aws-access-key"');
  redacted = redacted.replace(URL_WITH_CREDENTIALS, 'REDACTED:"credentialed-url"');
  redacted = redacted.replace(LONG_TOKEN, 'REDACTED:"long-token"');

  for (const pattern of options.customRedactionRegexes) {
    try {
      const regex = new RegExp(pattern, "g");
      redacted = redacted.replace(regex, 'REDACTED:"custom"');
    } catch (error) {
      console.warn(`[obsidian-change-log] Invalid redaction regex: ${pattern}`, error);
    }
  }

  return redacted;
}

export function redactDiffPack<T extends { headings: string[]; unifiedDiff: string }>(
  diffPack: T,
  options: RedactionOptions
): T {
  if (!options.enableRedaction) {
    return diffPack;
  }

  return {
    ...diffPack,
    headings: diffPack.headings.map((heading) => redactText(heading, options)),
    unifiedDiff: redactText(diffPack.unifiedDiff, options),
  };
}

import { RedactionOptions } from "./types";

import { GITLEAKS_RULES } from "./gitleaksRules";

const URL_WITH_CREDENTIALS = /https?:\/\/[^/\s]+:[^@\s]+@[^\s]+/g;

export function redactText(text: string, options: RedactionOptions): string {
  if (!options.enableRedaction) {
    return text;
  }

  let redacted = text;

  // 1. Redact URLs with credentials first (common leak not always covered by gitleaks)
  redacted = redacted.replace(URL_WITH_CREDENTIALS, 'REDACTED:"credentialed-url"');

  // 2. Apply Gitleaks rules
  for (const rule of GITLEAKS_RULES) {
    redacted = redacted.replace(rule.regex, `REDACTED:"${rule.id}"`);
  }

  // 3. Apply custom user rules
  for (const pattern of options.customRedactionRegexes) {
    try {
      const regex = new RegExp(pattern, "g");
      redacted = redacted.replace(regex, 'REDACTED:"custom"');
    } catch (error) {
      console.warn(`[chronicle] Invalid redaction regex: ${pattern}`, error);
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

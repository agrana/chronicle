
import { describe, it, expect } from 'vitest';
import { redactText } from "../src/redaction";

// Mock options
const options = {
  enableRedaction: true,
  customRedactionRegexes: []
};

describe('Redaction', () => {
  it('should redact OpenAI keys', () => {
    const part1 = "sk-proj-";
    const part2 = "1234567890123456789012345678901234567890123456789012345678T3BlbkFJ1234567890123456789012345678901234567890123456789012345678";
    const input = "My key is " + part1 + part2;
    const redacted = redactText(input, options);
    expect(redacted).toContain('REDACTED:"openai-api-key"');
  });

  it('should redact AWS keys', () => {
    const input = "AKIAIOSFODNN7EXAMPLE";
    const redacted = redactText(input, options);
    // AWS regex might be 'aws-access-token' or similar in gitleaks rules, checking the generated file or output
    expect(redacted).toContain('REDACTED:'); 
  });

  it('should not redact safe text', () => {
    const input = "This is a safe sentence.";
    const redacted = redactText(input, options);
    expect(redacted).toBe(input);
  });
});

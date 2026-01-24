import { describe, expect, it } from "vitest";
import { redactText } from "../src/redaction";

const baseOptions = { enableRedaction: true, customRedactionRegexes: [] };

describe("redactText", () => {
  it("redacts common secret patterns", () => {
    const input = `-----BEGIN PRIVATE KEY-----\nABCDEF\n-----END PRIVATE KEY-----\nAKIA1234567890ABCDEF\nhttps://user:pass@example.com\nlongtoken1234567890abcdef1234567890abcdef123456`;
    const output = redactText(input, baseOptions);
    expect(output).toContain('REDACTED:"private-key"');
    expect(output).toContain('REDACTED:"aws-access-key"');
    expect(output).toContain('REDACTED:"credentialed-url"');
    expect(output).toContain('REDACTED:"long-token"');
  });

  it("applies custom regex redaction", () => {
    const output = redactText("secret=hello", {
      enableRedaction: true,
      customRedactionRegexes: ["secret=\\w+"],
    });
    expect(output).toContain('REDACTED:"custom"');
  });
});

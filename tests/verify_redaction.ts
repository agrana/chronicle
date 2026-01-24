
import { redactText } from "../src/redaction";
import { GITLEAKS_RULES } from "../src/gitleaksRules";

// Mock options
const options = {
  enableRedaction: true,
  customRedactionRegexes: []
};

// Test cases with known patterns from gitleaks (dummy data)
const tests = [
  {
    name: "OpenAI Key",
    input: "My key is " + "sk-proj-" + "1234567890123456789012345678901234567890123456789012345678T3BlbkFJ1234567890123456789012345678901234567890123456789012345678",
    shouldRedact: true
  },
  {
    name: "AWS Key",
    input: "AKIAIOSFODNN7EXAMPLE",
    shouldRedact: true
  },
  {
    name: "Generic API Key (heuristic)",
    input: "api_key = '12345678901234567890'", // Might be caught by generic-api-key rule
    shouldRedact: true
  },
  {
    name: "Safe Text",
    input: "This is a safe sentence with no secrets.",
    shouldRedact: false
  }
];

console.log("Running redaction tests...");
let passed = 0;
let failed = 0;

tests.forEach(t => {
  const redacted = redactText(t.input, options);
  const isRedacted = redacted.includes("REDACTED:");

  if (t.shouldRedact === isRedacted) {
    console.log(`[PASS] ${t.name}`);
    passed++;
  } else {
    console.error(`[FAIL] ${t.name}`);
    console.error(`  Input: ${t.input}`);
    console.error(`  Output: ${redacted}`);
    failed++;
  }
});

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);

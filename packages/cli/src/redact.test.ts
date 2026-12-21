import { describe, it, expect } from "vitest";
import { detect, redactOnce } from "./redact";

const SAMPLE = "Acme Corp: email dana@example.com, card 4111 1111 1111 1111, re Project Falcon.";

describe("redactOnce", () => {
  it("pseudonymises by default", () => {
    const r = redactOnce(SAMPLE);
    expect(r.text).toContain("[EMAIL_1]");
    expect(r.text).toContain("[CARD_1]");
    expect(r.text).not.toContain("dana@example.com");
  });

  it("supports label and redacted modes", () => {
    expect(redactOnce(SAMPLE, { mode: "label" }).text).toContain("[EMAIL]");
    expect(redactOnce(SAMPLE, { mode: "redacted" }).text).toContain("[REDACTED]");
  });

  it("applies always/never lists in every mode", () => {
    for (const mode of ["pseudonym", "label", "redacted"] as const) {
      const r = redactOnce(SAMPLE, { mode, alwaysRedact: ["Project Falcon"], neverRedact: ["dana@example.com"] });
      expect(r.text).not.toContain("Project Falcon");
      expect(r.text).toContain("dana@example.com");
    }
  });

  it("respects --only", () => {
    const r = redactOnce(SAMPLE, { only: ["email"] });
    expect(r.text).toContain("[EMAIL_1]");
    expect(r.text).toContain("4111 1111 1111 1111");
  });
});

describe("detect", () => {
  it("reports positions that slice back to the value", () => {
    for (const m of detect(SAMPLE)) expect(SAMPLE.slice(m.start, m.end)).toBe(m.text);
  });
});

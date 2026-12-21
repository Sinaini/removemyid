import { describe, it, expect } from "vitest";
import { createVault } from "./vault";

describe("createVault", () => {
  it("pseudonymizes and restores round-trip", () => {
    const vault = createVault();
    const input = "Email dana@example.com or call +1 (415) 555-2671 about the invoice.";
    const { text, replaced } = vault.pseudonymize(input);
    expect(text).not.toContain("dana@example.com");
    expect(text).toContain("[EMAIL_1]");
    expect(text).toContain("[PHONE_1]");
    expect(replaced.length).toBe(2);
    expect(vault.restore(text)).toBe(input);
  });

  it("keeps tokens stable across turns of one conversation", () => {
    const vault = createVault();
    const a = vault.pseudonymize("Reach me at dana@example.com").text;
    const b = vault.pseudonymize("Again: dana@example.com and bob@example.org").text;
    expect(a).toContain("[EMAIL_1]");
    expect(b).toContain("[EMAIL_1]");
    expect(b).toContain("[EMAIL_2]");
  });

  it("restores tokens a model rewrote without brackets or in another case", () => {
    const vault = createVault();
    vault.pseudonymize("dana@example.com");
    expect(vault.restore("Write to EMAIL_1 today")).toBe("Write to dana@example.com today");
    expect(vault.restore("Write to [email_1].")).toBe("Write to dana@example.com.");
  });

  it("leaves tokens it never issued untouched", () => {
    const vault = createVault();
    vault.pseudonymize("dana@example.com");
    expect(vault.restore("[EMAIL_7] and [PERSON_1]")).toBe("[EMAIL_7] and [PERSON_1]");
    expect(vault.restore("MYEMAIL_1 EMAIL_12")).toBe("MYEMAIL_1 EMAIL_12");
  });

  it("always redacts custom terms and never redacts allowlisted ones", () => {
    const vault = createVault({
      alwaysRedact: ["Project Falcon"],
      neverRedact: ["support@acme.com"],
    });
    const { text } = vault.pseudonymize(
      "Project Falcon ships soon. Contact support@acme.com or jane@acme.com."
    );
    expect(text).toContain("[TERM_1] ships soon");
    expect(text).toContain("support@acme.com");
    expect(text).toContain("[EMAIL_1]");
  });

  it("survives a snapshot round-trip and continues numbering", () => {
    const first = createVault();
    first.pseudonymize("a@example.com b@example.com");
    const second = createVault({}, JSON.parse(JSON.stringify(first.snapshot())));
    expect(second.restore("[EMAIL_2]")).toBe("b@example.com");
    expect(second.pseudonymize("c@example.com").text).toBe("[EMAIL_3]");
    expect(second.pseudonymize("a@example.com").text).toBe("[EMAIL_1]");
  });

  it("restores tokens split across stream chunks", () => {
    const vault = createVault();
    vault.pseudonymize("dana@example.com and bob@example.org");
    const restorer = vault.createStreamRestorer();
    const chunks = ["Hi [EM", "AIL_1], also ", "EMAIL", "_2", " ok", "."];
    const out = chunks.map((c) => restorer.push(c)).join("") + restorer.flush();
    expect(out).toBe("Hi dana@example.com, also bob@example.org ok.");
  });

  it("streams plain text through unchanged", () => {
    const vault = createVault();
    const restorer = vault.createStreamRestorer();
    const text = "Nothing sensitive here, just words [and brackets].";
    let out = "";
    for (const ch of text) out += restorer.push(ch);
    out += restorer.flush();
    expect(out).toBe(text);
  });
});

describe("vault.reserve", () => {
  it("skips token numbers already on the page so two values never share one", () => {
    const vault = createVault();
    vault.reserve("Earlier: write to [EMAIL_1] and [EMAIL_3], call [PHONE_2]");
    expect(vault.pseudonymize("bob@example.org").text).toBe("[EMAIL_4]");
    expect(vault.pseudonymize("+1 415 555 2671").text).toBe("[PHONE_3]");
  });

  it("does not restore reserved tokens it never issued", () => {
    const vault = createVault();
    vault.reserve("[EMAIL_1]");
    vault.pseudonymize("bob@example.org");
    expect(vault.restore("[EMAIL_1] vs [EMAIL_2]")).toBe("[EMAIL_1] vs bob@example.org");
  });

  it("ignores its own tokens and unknown prefixes", () => {
    const vault = createVault();
    vault.pseudonymize("a@example.com");
    vault.reserve("[EMAIL_1] [FOO_9]");
    expect(vault.pseudonymize("b@example.com").text).toBe("[EMAIL_2]");
  });
});

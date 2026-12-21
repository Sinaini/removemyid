# @removemyid/core

DOM-free PII detection, redaction and **reversible pseudonymisation**. Runs in
browsers, Web Workers, Node and Deno. This is the engine behind
[removemyid.com](https://www.removemyid.com), its browser extension, LLM proxy
and MCP server.

```ts
import { createVault, redactText } from "@removemyid/core";

// One-way redaction
redactText("Mail dana@example.com", undefined, undefined, "label").redactedText;
// → "Mail [EMAIL]"

// Reversible: for sending text to an LLM and reading the answer
const vault = createVault({ alwaysRedact: ["Project Falcon"] });
const { text } = vault.pseudonymize("Project Falcon: email dana@example.com");
// → "[TERM_1]: email [EMAIL_1]"
vault.restore("I emailed [EMAIL_1] about [TERM_1].");
// → "I emailed dana@example.com about Project Falcon."

// Streaming: tokens split across chunks are held back until complete
const s = vault.createStreamRestorer();
s.push("Hi [EMA") + s.push("IL_1]!") + s.flush(); // → "Hi dana@example.com!"
```

A vault is conversation-scoped (the same value keeps its token across turns),
serialisable (`vault.snapshot()` / `createVault(config, snapshot)`), and
tolerant of models that drop brackets or change case. It only ever restores
tokens it issued.

Detects emails, phones, cards (Luhn), IBANs (mod-97), routing numbers, SSNs,
national IDs (including Israeli ID checksum), passports, licences, API keys,
IPs, MACs, URLs, postcodes, dates, ages, and names/places (English, via
compromise). It's regex and lightweight NLP, not a trained model: a strong
first pass, not a compliance guarantee.

import { describe, it, expect } from "vitest";
import { findPeople } from "./nlp";

describe("findPeople in delimited text", () => {
  it("keeps the surname when a delimiter follows without a space", () => {
    expect(findPeople("Dana Levi,dana@example.com").map((m) => m.text)).toEqual(["Dana Levi"]);
  });

  it("does not include trailing punctuation", () => {
    expect(findPeople("Dear John Smith,").map((m) => m.text)).toEqual(["John Smith"]);
  });
});

describe("names in delimited rows", () => {
  it("finds full names when there is no space after the delimiter", async () => {
    const { createVault } = await import("./vault");
    const v = createVault();
    expect(v.pseudonymize("name,email\nDana Levi,dana.levi@example.com\nBob Stone,bob@x.org\n").text).toBe(
      "name,email\n[PERSON_1],[EMAIL_1]\n[PERSON_2],[EMAIL_2]\n"
    );
    expect(createVault().pseudonymize("Dana Levi;+1 415 555 2671").text).toBe("[PERSON_1];[PHONE_1]");
  });
});

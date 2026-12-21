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

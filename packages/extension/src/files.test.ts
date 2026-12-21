import { describe, expect, it } from "vitest";
import { createVault } from "@removemyid/core";
import { cleanFiles, decodeUtf8, isTextLike, MAX_TEXT_BYTES } from "./files";

const csv = "name,email,phone\nDana Levi,dana.levi@example.com,+1 415 555 2671\nBob Stone,bob.stone@example.org,+1 415 555 0199\n";

describe("isTextLike", () => {
  it("accepts text by extension or MIME, rejects binaries", () => {
    expect(isTextLike({ name: "customers.CSV", type: "" })).toBe(true);
    expect(isTextLike({ name: "notes", type: "text/plain" })).toBe(true);
    expect(isTextLike({ name: "data.json", type: "application/json" })).toBe(true);
    expect(isTextLike({ name: "report.pdf", type: "application/pdf" })).toBe(false);
    expect(isTextLike({ name: "scan.png", type: "image/png" })).toBe(false);
    expect(isTextLike({ name: "book.xlsx", type: "" })).toBe(false);
  });
});

describe("decodeUtf8", () => {
  it("keeps track of a BOM and rejects invalid UTF-8", () => {
    expect(decodeUtf8(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toEqual({ text: "A", bom: true });
    expect(decodeUtf8(new Uint8Array([0x63, 0x61, 0x66, 0xe9]))).toBeNull(); // "café" in Latin-1
  });
});

describe("cleanFiles", () => {
  it("cleans a CSV with the chat's vault, keeping name, type and order", async () => {
    const vault = createVault();
    vault.pseudonymize("write to dana.levi@example.com");
    const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "report.pdf", { type: "application/pdf" });
    const input = new File([csv], "customers.csv", { type: "text/csv" });
    const r = await cleanFiles([pdf, input], vault);

    expect(r.files.map((f) => f.name)).toEqual(["report.pdf", "customers.csv"]);
    expect(r.files[0]).toBe(pdf);
    expect(r.files[1].type).toBe("text/csv");
    const out = await r.files[1].text();
    expect(out).not.toMatch(/example\.(com|org)|555/);
    // Same placeholder as the chat already uses for Dana's address.
    expect(out).toContain("[EMAIL_1]");
    expect(out.split("\n")[0]).toBe("name,email,phone");
    expect(r.cleaned).toHaveLength(1);
    expect(r.unchecked).toEqual([{ file: pdf, reason: "type" }]);
    // And the AI's answer about the file comes back with real values.
    expect(vault.restore("Email [EMAIL_2]")).toBe("Email bob.stone@example.org");
  });

  it("passes clean text files through untouched", async () => {
    const f = new File(["just some notes about the roadmap"], "notes.txt", { type: "text/plain" });
    const r = await cleanFiles([f], createVault());
    expect(r.files[0]).toBe(f);
    expect(r.cleaned).toEqual([]);
  });

  it("keeps the BOM Excel puts on CSVs", async () => {
    const f = new File([new Uint8Array([0xef, 0xbb, 0xbf]), csv], "x.csv", { type: "text/csv" });
    const r = await cleanFiles([f], createVault());
    expect([...new Uint8Array(await r.files[0].arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  });

  it("reports files it can't check instead of guessing", async () => {
    const latin1 = new File([new Uint8Array([0x63, 0x61, 0x66, 0xe9])], "old.csv", { type: "text/csv" });
    const big = new File([new Uint8Array(MAX_TEXT_BYTES + 1).fill(0x61)], "big.log", { type: "text/plain" });
    const r = await cleanFiles([latin1, big], createVault());
    expect(r.unchecked.map((u) => u.reason)).toEqual(["encoding", "size"]);
    expect(r.files).toEqual([latin1, big]);
  });
});

describe("accepts", () => {
  const csv = { name: "customers.csv", type: "text/csv" };
  it("matches the accept attribute the way the browser does", async () => {
    const { accepts } = await import("./files");
    expect(accepts({ accept: "" }, csv)).toBe(true);
    expect(accepts({ accept: "image/*" }, csv)).toBe(false);
    expect(accepts({ accept: "image/*,video/*" }, { name: "a.png", type: "image/png" })).toBe(true);
    expect(accepts({ accept: ".pdf, .CSV" }, csv)).toBe(true);
    expect(accepts({ accept: "text/csv" }, csv)).toBe(true);
  });
});

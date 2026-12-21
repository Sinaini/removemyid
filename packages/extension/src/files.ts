import type { Vault } from "@removemyid/core";

/**
 * Cleaning files on their way into an AI chat. Text-like files are read,
 * pseudonymised with the conversation's vault (so placeholders match the
 * chat, and the AI's answers about the file are restored too) and rebuilt
 * under the same name and type. Everything else is reported as unchecked so
 * the user decides, never passed through silently.
 */

/** Above this, scanning would freeze the page for too long. */
export const MAX_TEXT_BYTES = 2 * 1024 * 1024;

const TEXT_EXTENSIONS = new Set([
  "txt", "text", "md", "markdown", "csv", "tsv", "json", "jsonl", "ndjson", "xml", "yaml", "yml",
  "log", "ini", "cfg", "conf", "toml", "env", "properties", "html", "htm", "rtf", "eml", "vcf", "ics",
  "sql", "js", "mjs", "cjs", "ts", "tsx", "jsx", "py", "rb", "go", "rs", "java", "kt", "cs", "c", "h",
  "cpp", "hpp", "php", "sh", "ps1", "bat", "r", "swift", "scala", "css", "scss", "vue", "svelte",
]);

const TEXT_MIME = /^(text\/|application\/(json|ld\+json|xml|x-yaml|yaml|javascript|x-ndjson|sql|x-sh|rtf)$)/;

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function isTextLike(file: { name: string; type: string }): boolean {
  return TEXT_MIME.test(file.type) || TEXT_EXTENSIONS.has(extensionOf(file.name));
}

export type Unchecked = { file: File; reason: "type" | "size" | "encoding" };

export interface FileReport {
  name: string;
  replaced: { category: string; original: string; token: string }[];
}

export interface CleanResult {
  /** Files to upload, in the original order: cleaned copies, untouched text files, and the unchecked ones. */
  files: File[];
  /** Per text file that had something hidden. */
  cleaned: FileReport[];
  /** Files we could not check. */
  unchecked: Unchecked[];
}

const BOM = [0xef, 0xbb, 0xbf];

/** Strict UTF-8 decode. Returns null for anything that isn't valid UTF-8, so a Latin-1 CSV is never mangled. */
export function decodeUtf8(bytes: Uint8Array): { text: string; bom: boolean } | null {
  const bom = bytes.length >= 3 && BOM.every((b, i) => bytes[i] === b);
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bom ? bytes.subarray(3) : bytes);
    return { text, bom };
  } catch {
    return null;
  }
}

export async function cleanFiles(input: File[], vault: Vault): Promise<CleanResult> {
  const files: File[] = [];
  const cleaned: FileReport[] = [];
  const unchecked: Unchecked[] = [];

  for (const file of input) {
    if (!isTextLike(file)) {
      unchecked.push({ file, reason: "type" });
      files.push(file);
      continue;
    }
    if (file.size > MAX_TEXT_BYTES) {
      unchecked.push({ file, reason: "size" });
      files.push(file);
      continue;
    }
    const decoded = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
    if (!decoded) {
      unchecked.push({ file, reason: "encoding" });
      files.push(file);
      continue;
    }
    const { text, replaced } = vault.pseudonymize(decoded.text);
    if (replaced.length === 0) {
      files.push(file);
      continue;
    }
    const parts: BlobPart[] = decoded.bom ? [new Uint8Array(BOM), text] : [text];
    files.push(new File(parts, file.name, { type: file.type, lastModified: file.lastModified }));
    cleaned.push({ name: file.name, replaced });
  }
  return { files, cleaned, unchecked };
}

export function describeUnchecked(u: Unchecked): string {
  if (u.reason === "size") return "too large to check";
  if (u.reason === "encoding") return "not UTF-8 text, so it can't be checked safely";
  const ext = extensionOf(u.file.name).toUpperCase();
  return ext ? `${ext} files can't be checked yet` : "this file type can't be checked yet";
}

/** Does a file input's `accept` attribute allow this file? */
export function accepts(input: { accept: string }, file: { name: string; type: string }): boolean {
  const rules = input.accept.split(",").map((r) => r.trim().toLowerCase()).filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((r) =>
    r.startsWith(".") ? name.endsWith(r) : r.endsWith("/*") ? type.startsWith(r.slice(0, -1)) : type === r
  );
}

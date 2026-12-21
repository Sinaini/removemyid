import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { ALL_CATEGORIES, type ReplacementMode } from "@removemyid/core";
import { detect, redactOnce } from "./redact";
import { startMcpServer } from "./mcp";

const HELP = `removemyid — remove personal data from text, locally.

Usage:
  removemyid [file] [options]          redact a file (or stdin) to stdout
  removemyid check [file]              list what would be redacted; exit 1 if anything found
  removemyid mcp [--root DIR ...]      run the MCP server over stdio

Options:
  -m, --mode <mode>       pseudonym (default) | label | redacted
  -o, --out <file>        write to a file instead of stdout
      --only <list>       comma-separated categories to detect
      --skip <list>       comma-separated categories to ignore
      --always <list>     comma-separated terms always redacted
      --never <list>      comma-separated terms never redacted
      --root <dir>        (mcp) directory the agent may read/write; repeatable
      --json              (check) machine-readable output
  -h, --help

Categories: ${ALL_CATEGORIES.filter((c) => c !== "manual").join(", ")}

Examples:
  pbpaste | removemyid | pbcopy
  removemyid customers.csv -o customers.redacted.csv
  git diff | removemyid check
  claude mcp add removemyid -- npx -y @removemyid/cli mcp --root .
`;

const csv = (v: string | undefined) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

async function readInput(file: string | undefined): Promise<string> {
  if (file && file !== "-") return readFile(file, "utf8");
  if (process.stdin.isTTY) {
    process.stderr.write(HELP);
    process.exit(2);
  }
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      mode: { type: "string", short: "m" },
      out: { type: "string", short: "o" },
      only: { type: "string" },
      skip: { type: "string" },
      always: { type: "string" },
      never: { type: "string" },
      root: { type: "string", multiple: true },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return void process.stdout.write(HELP);

  const config = {
    only: csv(values.only),
    skip: csv(values.skip),
    alwaysRedact: csv(values.always),
    neverRedact: csv(values.never),
  };

  const [command, ...rest] = positionals;

  if (command === "mcp") {
    return startMcpServer({ ...config, roots: values.root?.length ? values.root : [process.cwd()] });
  }

  if (command === "check") {
    const input = await readInput(rest[0]);
    const found = detect(input, config);
    if (values.json) {
      process.stdout.write(JSON.stringify({ total: found.length, matches: found }, null, 2) + "\n");
    } else if (found.length === 0) {
      process.stderr.write("No personal data found.\n");
    } else {
      for (const m of found) {
        const line = input.slice(0, m.start).split("\n").length;
        process.stdout.write(`line ${line}\t${m.category}\t${m.text}\n`);
      }
      process.stderr.write(`\n${found.length} item(s) found.\n`);
    }
    process.exitCode = found.length ? 1 : 0;
    return;
  }

  const mode = (values.mode ?? "pseudonym") as ReplacementMode;
  if (!["pseudonym", "label", "redacted"].includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  const input = await readInput(command);
  const result = redactOnce(input, { ...config, mode });
  if (values.out) await writeFile(values.out, result.text, "utf8");
  else process.stdout.write(result.text);
  const summary = Object.entries(result.counts).map(([c, n]) => `${c}=${n}`).join(", ");
  process.stderr.write(`removemyid: ${result.total} item(s) redacted${summary ? ` (${summary})` : ""}\n`);
}

main().catch((err) => {
  process.stderr.write(`removemyid: ${err instanceof Error ? err.message : err}\n`);
  process.exit(1);
});

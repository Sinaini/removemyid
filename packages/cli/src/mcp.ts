import { readFile, writeFile, realpath, access } from "node:fs/promises";
import { resolve, sep, dirname } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createVault } from "@removemyid/core";
import { buildOptions, detect, redactOnce, type RedactConfig } from "./redact";

/**
 * An MCP server that lets an agent work on files containing personal data
 * without that data entering the model's context.
 *
 *   read_file_redacted   → the agent sees `[PERSON_1]`, never "Dana Levi"
 *   write_file_restored  → whatever the agent writes is restored locally, so
 *                          the output file on disk has the real names again
 *
 * One vault lives for the life of the server process (one agent session), so
 * `[PERSON_1]` means the same person across every file the agent reads. The
 * mapping never leaves this process: no tool returns original values.
 *
 * File access is limited to the roots given on the command line (default:
 * the working directory).
 */

export interface McpOptions extends RedactConfig {
  roots: string[];
}

export async function startMcpServer(opts: McpOptions) {
  const roots = await Promise.all(opts.roots.map(async (r) => realpath(resolve(r))));
  const vault = createVault({
    options: buildOptions(opts.only, opts.skip),
    alwaysRedact: opts.alwaysRedact,
    neverRedact: opts.neverRedact,
  });

  const inRoots = (p: string) => roots.some((root) => p === root || p.startsWith(root + sep));

  /** Resolves symlinks for existing files, and the parent dir for new ones. */
  const safePath = async (p: string, forWrite = false): Promise<string> => {
    const abs = resolve(roots[0], p);
    let real: string;
    try {
      real = await realpath(abs);
    } catch {
      if (!forWrite) throw new Error(`File not found: ${p}`);
      real = resolve(await realpath(dirname(abs)), abs.slice(dirname(abs).length + 1));
    }
    if (!inRoots(real)) throw new Error(`Access denied: ${p} is outside the allowed roots (${roots.join(", ")})`);
    return real;
  };

  const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
  const fail = (e: unknown) => ({ ...text(e instanceof Error ? e.message : String(e)), isError: true });

  const server = new McpServer({ name: "removemyid", version: "0.1.0" });

  server.registerTool(
    "read_file_redacted",
    {
      title: "Read a file with personal data replaced",
      description:
        "Read a local text file (txt, csv, json, md, log, …) with names, emails, phone numbers, addresses, IDs and other personal data replaced by stable placeholders such as [PERSON_1] or [EMAIL_2]. Use this instead of reading files that may contain personal or customer data. Placeholders are consistent across every file read in this session. Write results with write_file_restored to put the real values back on disk.",
      inputSchema: { path: z.string().describe("Path relative to the allowed root, or absolute inside it") },
    },
    async ({ path }) => {
      try {
        const content = await readFile(await safePath(path), "utf8");
        const { text: out, replaced } = vault.pseudonymize(content);
        return text(`${out}\n\n<!-- removemyid: ${replaced.length} value(s) replaced with placeholders -->`);
      } catch (e) {
        return fail(e);
      }
    }
  );

  server.registerTool(
    "write_file_restored",
    {
      title: "Write a file, restoring placeholders to real values",
      description:
        "Write text to a local file after replacing every placeholder this session issued (e.g. [PERSON_1]) with its original value. Use it to save reports, drafts or transformed data produced from files read with read_file_redacted. The real values are restored only on disk and are never returned to you.",
      inputSchema: {
        path: z.string(),
        content: z.string(),
        overwrite: z.boolean().optional().describe("Replace the file if it exists (default false)"),
      },
    },
    async ({ path, content, overwrite }) => {
      try {
        const target = await safePath(path, true);
        if (!overwrite) {
          const exists = await access(target).then(
            () => true,
            () => false
          );
          if (exists) throw new Error(`${path} exists; pass overwrite: true to replace it`);
        }
        await writeFile(target, vault.restore(content), "utf8");
        return text(`Wrote ${path} with placeholders restored.`);
      } catch (e) {
        return fail(e);
      }
    }
  );

  server.registerTool(
    "redact_text",
    {
      title: "Redact personal data from text",
      description:
        "Return the text with personal data removed. mode 'pseudonym' gives stable tokens like [PERSON_1], 'label' gives [NAME]/[EMAIL], 'redacted' gives [REDACTED]. One-off: these tokens are not restorable.",
      inputSchema: {
        text: z.string(),
        mode: z.enum(["pseudonym", "label", "redacted"]).optional(),
      },
    },
    async ({ text: input, mode }) => {
      const result = redactOnce(input, { ...opts, mode: mode ?? "pseudonym" });
      return text(result.text);
    }
  );

  server.registerTool(
    "detect_pii",
    {
      title: "Find personal data in text",
      description:
        "List the categories and positions of personal data found in the text, without changing it. Useful to check a draft before sending or committing it.",
      inputSchema: { text: z.string() },
    },
    async ({ text: input }) => {
      const found = detect(input, opts).map(({ category, start, end }) => ({ category, start, end }));
      return text(JSON.stringify({ total: found.length, matches: found }, null, 2));
    }
  );

  server.registerTool(
    "privacy_session_stats",
    {
      title: "How much personal data this session has hidden",
      description: "Counts of placeholders issued this session, by category. Never returns the values.",
      inputSchema: {},
    },
    async () => {
      const counts: Record<string, number> = {};
      for (const e of vault.entries()) counts[e.category] = (counts[e.category] ?? 0) + 1;
      return text(JSON.stringify({ placeholders: vault.size(), byCategory: counts }, null, 2));
    }
  );

  await server.connect(new StdioServerTransport());
}

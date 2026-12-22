import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { createVault } from "@removemyid/core";
import { loadConfig, PRESET_UPSTREAMS, type ProxyConfig } from "./config";
import { pseudonymizeRequest, restoreDeep } from "./transform";
import { createSseRestorer } from "./sse";

/**
 * A drop-in base URL for LLM APIs that pseudonymises personal data on the way
 * out and restores it on the way back. Point any OpenAI- or Anthropic-
 * compatible client at it:
 *
 *   OPENAI_BASE_URL=http://localhost:8787/v1
 *   ANTHROPIC_BASE_URL=http://localhost:8787/anthropic
 *
 * Auth headers are passed straight through: the proxy never stores keys.
 */

const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "content-length",
  "accept-encoding",
  "upgrade",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
]);

const totals = { requests: 0, replaced: 0, attachments: 0, attachmentsBlocked: 0, byCategory: {} as Record<string, number>, since: new Date().toISOString() };

function resolveTarget(url: string, config: ProxyConfig): string {
  const [, first, rest] = /^\/([^/?]+)(.*)$/.exec(url) ?? [];
  if (first && PRESET_UPSTREAMS[first]) return PRESET_UPSTREAMS[first] + (rest || "/");
  return config.upstream + url;
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

/** The part of the log line about files, which leave (or don't) as they are. */
function attachmentNote(count: number, blocked: boolean): string {
  return `${count} attachment${count === 1 ? "" : "s"} ${blocked ? "BLOCKED" : "sent unprotected"}`;
}

function rejectAttachments(res: ServerResponse, count: number) {
  totals.attachmentsBlocked += count;
  json(res, 403, {
    error: {
      type: "attachments_blocked",
      message:
        "RemoveMyID blocked this request because it contains a file or image, which can't be protected. Turn off \"Block attachments\" in the add-on to allow it.",
    },
  });
}

export function createProxy(config: ProxyConfig = loadConfig()) {
  return createServer(async (req, res) => {
    const url = req.url ?? "/";
    if (url === "/healthz") return json(res, 200, { ok: true });
    if (url === "/removemyid/stats") return json(res, 200, totals);

    try {
      const target = resolveTarget(url, config);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v === undefined || HOP_BY_HOP.has(k.toLowerCase())) continue;
        headers.set(k, Array.isArray(v) ? v.join(", ") : v);
      }
      headers.set("accept-encoding", "identity");

      const vault = createVault({
        options: config.options,
        alwaysRedact: config.alwaysRedact,
        neverRedact: config.neverRedact,
        keepMachineValues: true,
      });

      let body: string | Uint8Array | undefined;
      if (req.method !== "GET" && req.method !== "HEAD") {
        const raw = await readBody(req);
        // Whatever the content type says: JSON sent as text/plain needs hiding too.
        let parsed: unknown;
        if (raw.length) {
          try {
            parsed = JSON.parse(raw.toString("utf8"));
          } catch {
            parsed = undefined;
          }
        }
        if (parsed !== undefined) {
          const { body: rewritten, stats } = pseudonymizeRequest(parsed, vault);
          body = JSON.stringify(rewritten);
          const blocked = config.blockAttachments && stats.attachments > 0;
          totals.requests += 1;
          totals.replaced += stats.replaced;
          for (const [c, n] of Object.entries(stats.byCategory)) totals.byCategory[c] = (totals.byCategory[c] ?? 0) + n;
          if (config.logStats) {
            const parts = Object.entries(stats.byCategory).map(([c, n]) => `${c}=${n}`);
            const files = stats.attachments ? `, ${attachmentNote(stats.attachments, blocked)}` : "";
            console.log(
              `${req.method} ${url} -> pseudonymised ${stats.replaced}${parts.length ? ` (${parts.join(", ")})` : ""}${files}`
            );
          }
          if (blocked) return rejectAttachments(res, stats.attachments);
          totals.attachments += stats.attachments;
        } else if (raw.length) {
          // A file upload or audio for transcription: nothing here is readable.
          if (config.logStats) console.log(`${req.method} ${url} -> ${attachmentNote(1, config.blockAttachments)}`);
          if (config.blockAttachments) return rejectAttachments(res, 1);
          totals.attachments += 1;
          body = new Uint8Array(raw);
        }
      }

      const upstream = await fetch(target, { method: req.method, headers, body });
      const outHeaders: Record<string, string> = {};
      upstream.headers.forEach((v, k) => {
        if (!HOP_BY_HOP.has(k) && k !== "content-encoding") outHeaders[k] = v;
      });
      const contentType = upstream.headers.get("content-type") ?? "";

      if (contentType.includes("text/event-stream") && upstream.body) {
        res.writeHead(upstream.status, outHeaders);
        const restorer = createSseRestorer(vault);
        for await (const chunk of Readable.fromWeb(upstream.body as any)) {
          const out = restorer.push(chunk as Uint8Array);
          if (out) res.write(out);
        }
        const tail = restorer.end();
        if (tail) res.write(tail);
        return res.end();
      }

      const text = await upstream.text();
      if (contentType.includes("json") && vault.size() > 0) {
        try {
          const restored = JSON.stringify(restoreDeep(JSON.parse(text), vault));
          res.writeHead(upstream.status, outHeaders);
          return res.end(restored);
        } catch {
          // Not valid JSON after all: fall through to a plain-text restore.
        }
      }
      res.writeHead(upstream.status, outHeaders);
      res.end(vault.size() > 0 ? vault.restore(text) : text);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) json(res, 502, { error: { message: "removemyid proxy: upstream request failed" } });
      else res.end();
    }
  });
}

const isMain = process.argv[1] && /server\.(ts|js|mjs|cjs)$/.test(process.argv[1]);
/**
 * Home Assistant writes the add-on's settings readable by root only, so the
 * container starts as root. Once they are read, nothing needs those rights.
 */
function dropRoot() {
  if (process.getuid?.() !== 0) return;
  const NODE_USER = 1000; // `node` in the official image
  try {
    process.setgroups!([NODE_USER]);
    process.setgid!(NODE_USER);
    process.setuid!(NODE_USER);
  } catch (err) {
    console.warn(`Could not switch to an unprivileged user: ${(err as Error).message}`);
  }
}

if (isMain) {
  let config: ProxyConfig;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(`Not starting, because your names would not be hidden. ${(err as Error).message}`);
    process.exit(1);
  }
  dropRoot();
  createProxy(config).listen(config.port, config.host, () => {
    console.log(`removemyid proxy listening on http://${config.host}:${config.port} -> ${config.upstream}`);
    console.log(`  always redact: ${config.alwaysRedact.length} term(s), never redact: ${config.neverRedact.length} term(s)`);
    if (!config.alwaysRedact.length) {
      console.warn("  WARNING: the always-hide list is empty. Only emails, phone numbers and common English names will be hidden.");
    }
  });
}

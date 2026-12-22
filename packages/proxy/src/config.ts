import { readFileSync, existsSync } from "node:fs";
import { ALL_CATEGORIES, defaultRedactionOptions, type PIICategory, type RedactionOptions } from "@removemyid/core";

/**
 * Upstreams reachable by path prefix, so one proxy can front several
 * providers: `http://proxy:8787/anthropic/v1/messages`. Requests without a
 * known prefix go to UPSTREAM_URL.
 */
export const PRESET_UPSTREAMS: Record<string, string> = {
  openai: "https://api.openai.com",
  anthropic: "https://api.anthropic.com",
  google: "https://generativelanguage.googleapis.com",
  openrouter: "https://openrouter.ai/api",
  mistral: "https://api.mistral.ai",
  groq: "https://api.groq.com/openai",
};

export interface ProxyConfig {
  port: number;
  host: string;
  upstream: string;
  alwaysRedact: string[];
  neverRedact: string[];
  options: RedactionOptions;
  /** Log per-request counts by category. Never logs values. */
  logStats: boolean;
  /** Refuse requests that contain files, which can't be pseudonymised. */
  blockAttachments: boolean;
}

const list = (value: string | undefined): string[] =>
  (value ?? "")
    .split(/[,\n]/)
    .map((v) => v.trim())
    .filter(Boolean);

function optionsFrom(enabled: string[], disabled: string[]): RedactionOptions {
  const options = defaultRedactionOptions();
  const known = (c: string): c is PIICategory => (ALL_CATEGORIES as string[]).includes(c);
  if (enabled.length) {
    for (const c of ALL_CATEGORIES) options[c].enabled = c === "manual";
    for (const c of enabled) if (known(c)) options[c].enabled = true;
  }
  for (const c of disabled) if (known(c)) options[c].enabled = false;
  return options;
}

/**
 * Environment variables, or a Home Assistant add-on's /data/options.json when
 * present (the add-on writes the user's UI settings there).
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ProxyConfig {
  const haOptionsPath = env.HA_OPTIONS_PATH ?? "/data/options.json";
  let ha: Record<string, unknown> = {};
  if (existsSync(haOptionsPath)) {
    try {
      ha = JSON.parse(readFileSync(haOptionsPath, "utf8"));
    } catch {
      // A malformed options file falls back to env vars rather than crashing.
    }
  }
  const haList = (key: string): string[] => (Array.isArray(ha[key]) ? (ha[key] as string[]) : []);
  const haString = (key: string): string | undefined => (typeof ha[key] === "string" ? (ha[key] as string) : undefined);

  const preset = haString("upstream") ?? env.UPSTREAM ?? "";
  const upstream =
    haString("custom_upstream_url") || env.UPSTREAM_URL || PRESET_UPSTREAMS[preset] || PRESET_UPSTREAMS.openai;

  return {
    port: Number(env.PORT ?? 8787),
    host: env.HOST ?? "0.0.0.0",
    upstream: upstream.replace(/\/+$/, ""),
    alwaysRedact: [...haList("always_redact"), ...list(env.ALWAYS_REDACT)],
    neverRedact: [...haList("never_redact"), ...list(env.NEVER_REDACT)],
    options: optionsFrom(
      [...haList("only_categories"), ...list(env.ONLY_CATEGORIES)],
      [...haList("skip_categories"), ...list(env.SKIP_CATEGORIES)]
    ),
    logStats: (ha.log_stats ?? env.LOG_STATS ?? "true").toString() !== "false",
    blockAttachments: (ha.block_attachments ?? env.BLOCK_ATTACHMENTS ?? "false").toString() === "true",
  };
}

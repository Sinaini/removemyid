/// <reference types="chrome" />
import type { VaultSnapshot } from "@removemyid/core";

/**
 * Settings sync across the user's browsers (chrome.storage.sync). The vault,
 * which holds the real values, lives only in chrome.storage.session: in
 * memory, never synced, gone when the browser closes.
 */
export interface Settings {
  enabled: boolean;
  /** Check typed text when the user hits send, not just pasted text. */
  scanOnSend: boolean;
  /** Show real values in place of placeholders in the page. */
  restoreResponses: boolean;
  alwaysRedact: string[];
  neverRedact: string[];
  skipCategories: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  scanOnSend: true,
  restoreResponses: true,
  alwaysRedact: [],
  neverRedact: [],
  skipCategories: ["date"],
};

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get("settings");
  return { ...DEFAULT_SETTINGS, ...(stored.settings ?? {}) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.sync.set({ settings });
}

export const vaultKey = (host: string) => `vault:${host}`;
export const statsKey = "stats";

export interface Stats {
  hidden: number;
  byCategory: Record<string, number>;
}

export async function loadVault(host: string): Promise<VaultSnapshot | undefined> {
  const key = vaultKey(host);
  const stored = await chrome.storage.session.get(key);
  return stored[key] as VaultSnapshot | undefined;
}

export async function saveVault(host: string, snapshot: VaultSnapshot): Promise<void> {
  await chrome.storage.session.set({ [vaultKey(host)]: snapshot });
}

/** Counts only, kept locally: what the popup shows. */
export async function addStats(byCategory: Record<string, number>): Promise<void> {
  const { stats } = (await chrome.storage.local.get(statsKey)) as { stats?: Stats };
  const next: Stats = stats ?? { hidden: 0, byCategory: {} };
  for (const [c, n] of Object.entries(byCategory)) {
    next.hidden += n;
    next.byCategory[c] = (next.byCategory[c] ?? 0) + n;
  }
  await chrome.storage.local.set({ [statsKey]: next });
}

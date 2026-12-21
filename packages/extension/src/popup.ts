/// <reference types="chrome" />
import { loadSettings, saveSettings, statsKey, type Settings, type Stats } from "./settings";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

async function render() {
  const settings = await loadSettings();
  $<HTMLInputElement>("enabled").checked = settings.enabled;
  $<HTMLInputElement>("scanOnSend").checked = settings.scanOnSend;
  $<HTMLInputElement>("restoreResponses").checked = settings.restoreResponses;
  $<HTMLInputElement>("hideDates").checked = !settings.skipCategories.includes("date");
  $<HTMLTextAreaElement>("alwaysRedact").value = settings.alwaysRedact.join("\n");
  $<HTMLTextAreaElement>("neverRedact").value = settings.neverRedact.join("\n");

  const { stats } = (await chrome.storage.local.get(statsKey)) as { stats?: Stats };
  $("hidden").textContent = String(stats?.hidden ?? 0);

  const session = await chrome.storage.session.get(null);
  const count = Object.entries(session)
    .filter(([k]) => k.startsWith("vault:"))
    .reduce((n, [, v]) => n + ((v as { entries?: unknown[] })?.entries?.length ?? 0), 0);
  $("mappings").textContent = count
    ? `${count} placeholder${count > 1 ? "s" : ""} remembered until you close the browser`
    : "No placeholders this session";
}

async function save() {
  const current = await loadSettings();
  const hideDates = $<HTMLInputElement>("hideDates").checked;
  const skip = new Set(current.skipCategories);
  if (hideDates) skip.delete("date");
  else skip.add("date");
  const next: Settings = {
    ...current,
    enabled: $<HTMLInputElement>("enabled").checked,
    scanOnSend: $<HTMLInputElement>("scanOnSend").checked,
    restoreResponses: $<HTMLInputElement>("restoreResponses").checked,
    skipCategories: [...skip],
    alwaysRedact: lines($<HTMLTextAreaElement>("alwaysRedact").value),
    neverRedact: lines($<HTMLTextAreaElement>("neverRedact").value),
  };
  await saveSettings(next);
}

for (const id of ["enabled", "scanOnSend", "restoreResponses", "hideDates"]) $(id).addEventListener("change", save);
for (const id of ["alwaysRedact", "neverRedact"]) $(id).addEventListener("change", save);

$("forget").addEventListener("click", async () => {
  const session = await chrome.storage.session.get(null);
  await chrome.storage.session.remove(Object.keys(session).filter((k) => k.startsWith("vault:")));
  await render();
});

void render();

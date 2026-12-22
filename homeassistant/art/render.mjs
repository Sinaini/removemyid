// Renders the add-on's icon, logo and README illustrations from scene.html.
//   node homeassistant/art/render.mjs      (needs Chrome; set CHROME to its path if not found)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const out = resolve(here, "../removemyid_proxy");
const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const shots = [
  ["icon", 512, 512, "icon.png"],
  ["logo", 500, 200, "logo.png"],
  ["hero", 1400, 760, "images/how-it-works.png"],
  ["pair", 1400, 610, "images/what-the-ai-sees.png"],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(out, "images"), { recursive: true });
for (const [scene, w, h, file] of shots) {
  const target = join(out, file);
  const profile = mkdtempSync(join(tmpdir(), "ha-art-"));
  rmSync(target, { force: true });
  execFileSync(chrome, [
    "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--allow-file-access-from-files",
    "--default-background-color=00000000", "--virtual-time-budget=4000", `--user-data-dir=${profile}`,
    `--window-size=${w},${h}`, `--screenshot=${target}`,
    `${pathToFileURL(join(here, "scene.html"))}#${scene}`,
  ], { stdio: "ignore", timeout: 60000 });
  // On Windows Chrome's launcher returns before the screenshot is written.
  for (let i = 0; !existsSync(target) && i < 100; i++) await sleep(200);
  if (!existsSync(target)) throw new Error(`Chrome did not write ${file}`);
  await sleep(1000);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch {
    // Chrome can hold its temp profile open a little longer; harmless.
  }
  console.log(file);
}

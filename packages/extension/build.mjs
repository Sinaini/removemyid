// Bundles the extension into dist/ (load it via chrome://extensions →
// "Load unpacked"). `--zip` also writes removemyid-extension.zip for the
// Chrome Web Store. `--harness` adds harness.html, a fake chat page with a
// chrome.* stub, for testing the content script without installing.
import { build, context } from "esbuild";
import { cp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const args = new Set(process.argv.slice(2));
const out = "dist";

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp("static", out, { recursive: true });

const options = {
  entryPoints: { content: "src/content.ts", background: "src/background.ts", popup: "src/popup.ts" },
  bundle: true,
  outdir: out,
  format: "esm",
  target: "chrome114",
  legalComments: "none",
  minify: !args.has("--watch"),
  logLevel: "info",
};

if (args.has("--watch")) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  // Content scripts can't be ES modules: bundle that one as an IIFE.
  await build({ ...options, entryPoints: { background: "src/background.ts", popup: "src/popup.ts" } });
  await build({ ...options, entryPoints: { content: "src/content.ts" }, format: "iife" });
}

if (args.has("--harness")) {
  await cp("test/harness.html", `${out}/harness.html`);
  await cp("test/chrome-stub.js", `${out}/chrome-stub.js`);
}

if (args.has("--zip")) {
  const manifest = JSON.parse(await readFile(`${out}/manifest.json`, "utf8"));
  const zip = `removemyid-extension-${manifest.version}.zip`;
  await rm(zip, { force: true });
  execFileSync("tar", ["-a", "-c", "-f", `../${zip}`, "."], { cwd: out, stdio: "inherit" });
  await writeFile(".last-zip", zip);
  console.log(`wrote ${zip}`);
}

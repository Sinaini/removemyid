// Renders the Chrome Web Store images into store/assets/.
//   node store/render.mjs            (from packages/extension)
// Screenshots run the real content script against a generic demo chat page,
// so every card shown is the extension's actual UI. Needs Chrome installed;
// set CHROME to its path if it isn't in the usual place.
import { spawn, execSync } from "node:child_process";
import { createServer } from "node:http";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { appendFileSync, existsSync, rmSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";

const here = resolve(import.meta.dirname);
const t0 = Date.now();
const log = (m) => { if (process.env.RENDER_LOG) appendFileSync(process.env.RENDER_LOG, `${((Date.now() - t0) / 1000).toFixed(1)}s ${m}\n`); console.log(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (promise, what, ms = 20000) =>
  Promise.race([promise, sleep(ms).then(() => { throw new Error(`timed out: ${what}`); })]);

/** Minimal DevTools protocol client over Node's built-in WebSocket. */
async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0;
  const pending = new Map();
  const waiters = [];
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(new Error(msg.error.message));
      else ok(msg.result);
    } else if (msg.method) {
      for (const w of [...waiters]) if (w.method === msg.method && w.sessionId === msg.sessionId) {
        waiters.splice(waiters.indexOf(w), 1);
        w.ok(msg.params);
      }
    }
  };
  return {
    send: (method, params = {}, sessionId) =>
      within(new Promise((ok, fail) => {
        pending.set(++id, { ok, fail });
        ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      }), method),
    once: (method, sessionId) => new Promise((ok) => waiters.push({ method, sessionId, ok })),
    close: () => ws.close(),
  };
}
const ext = resolve(here, "..");
const stage = join(here, ".render");
const assets = join(here, "assets");
const root = resolve(ext, "../..");

const chrome =
  process.env.CHROME ??
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].find(existsSync);
if (!chrome) throw new Error("Chrome not found; set CHROME");

execSync("node build.mjs", { cwd: ext, stdio: "inherit" });

await rm(stage, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
await mkdir(join(stage, "fonts"), { recursive: true });
await mkdir(assets, { recursive: true });
for (const f of ["content.js", "content.css", "popup.js", "icons"]) await cp(join(ext, "dist", f), join(stage, f), { recursive: true });
await cp(join(ext, "test/chrome-stub.js"), join(stage, "chrome-stub.js"));
await cp(join(here, "scene.html"), join(stage, "scene.html"));
await cp(join(here, "promo.html"), join(stage, "promo.html"));
await cp(join(root, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"), join(stage, "fonts/inter.woff2"));
await cp(join(root, "node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2"), join(stage, "fonts/grotesk.woff2"));

// The real popup, with the storage stub and some believable state.
const seed = `<script src="chrome-stub.js"></script><script>
  chrome.storage.local.set({ stats: { hidden: 248, byCategory: {} } });
  chrome.storage.sync.set({ settings: { alwaysRedact: ["Acme Holdings", "Project Falcon", "14 Herzl St"], neverRedact: ["RemoveMyID"] } });
  chrome.storage.session.set({ "vault:chatgpt.com": { entries: new Array(9).fill({}) } });
</script>`;
const popup = (await readFile(join(ext, "static/popup.html"), "utf8")).replace('<script type="module"', `${seed}<script type="module"`);
await writeFile(join(stage, "popup-demo.html"), popup);

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  const path = join(stage, decodeURIComponent(new URL(req.url, "http://x").pathname));
  try {
    const body = await readFile(path);
    res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

const shots = [
  ["screenshot-1-paste.png", "scene.html?s=1", 1280, 800],
  ["screenshot-2-restore.png", "scene.html?s=2", 1280, 800],
  ["screenshot-3-send-check.png", "scene.html?s=3", 1280, 800],
  ["screenshot-4-files.png", "scene.html?s=4", 1280, 800],
  ["screenshot-5-private.png", "scene.html?s=5", 1280, 800],
  ["promo-small-440x280.png", "promo.html", 440, 280],
  ["promo-marquee-1400x560.png", "promo.html?marquee", 1400, 560],
];

// One headless Chrome, driven over the DevTools protocol. (Chrome's own
// --screenshot flag exits without writing a file about half the time on Windows.)
// A fresh profile each run: Chrome hands a new launch to any instance
// still using the same profile, and then never opens a debugging port.
const profile = await mkdtemp(join(tmpdir(), "removemyid-render-"));
const browser = spawn(chrome, [
  "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
  "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
]);
const portFile = join(profile, "DevToolsActivePort");
for (let i = 0; !existsSync(portFile) && i < 150; i++) await sleep(100);
if (!existsSync(portFile)) throw new Error("headless Chrome did not start");
const port = (await readFile(portFile, "utf8")).split("\n")[0];
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const cdp = await connect(webSocketDebuggerUrl);
// Kill the whole tree: on Windows, killing the parent leaves renderer and GPU
// processes holding the profile open.
function stopChrome() {
  try {
    if (process.platform === "win32") {
      // The launcher exits early and its children are detached from it, so
      // find every process using this run's profile folder.
      const tag = basename(profile);
      execSync(
        `powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name='chrome.exe'\\" | Where-Object { $_.CommandLine -like '*${tag}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"`,
        { stdio: "ignore" }
      );
    }
    else browser.kill();
  } catch {}
}
process.on("exit", stopChrome);
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => process.exit(1));

for (const [file, url, w, h] of shots) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const page = (method, params) => cdp.send(method, params, sessionId);
  await page("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await page("Page.enable");
  const loaded = cdp.once("Page.loadEventFired", sessionId);
  await page("Page.navigate", { url: `${base}/${url}` });
  await within(loaded, `load ${url}`);
  // Scenes act 300 ms after load and cards animate in; toasts close at 8 s.
  await sleep(2500);
  // Headless Chrome sometimes skips repainting a highlight range; force a frame.
  await page("Runtime.evaluate", { expression: "document.body.style.outline='1px solid transparent'; new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", awaitPromise: true });
  const { data } = await page("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  await writeFile(join(assets, file), Buffer.from(data, "base64"));
  await cdp.send("Target.closeTarget", { targetId });
  log(`wrote store/assets/${file}`);
}

log("shots done");
cdp.close();
stopChrome();
await sleep(800); // Windows releases file locks a moment after exit
log("chrome stopped");
server.closeAllConnections();
server.close();
if (!process.env.KEEP) await rm(stage, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
log("stage removed");
try { rmSync(profile, { recursive: true, force: true }); } catch {} // temp dir; the OS cleans up if this fails
process.exit(0);

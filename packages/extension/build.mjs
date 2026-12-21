// Bundles the extension into dist/ (load it via chrome://extensions →
// "Load unpacked"). `--zip` also writes removemyid-extension.zip for the
// Chrome Web Store. `--harness` adds harness.html, a fake chat page with a
// chrome.* stub, for testing the content script without installing.
import { build, context } from "esbuild";
import { cp, mkdir, rm, readFile, writeFile, readdir } from "node:fs/promises";
import { deflateRawSync, crc32 } from "node:zlib";
import { join, relative, sep } from "node:path";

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
  await writeFile(zip, await zipDir(out));
  await writeFile(".last-zip", zip);
  console.log(`wrote ${zip}`);
}

/**
 * Minimal zip writer (deflate, no dependencies). Shelling out to `tar -a`
 * produced a tarball under Git Bash, which the Chrome Web Store rejects.
 */
async function zipDir(dir) {
  const files = [];
  const walk = async (d) => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else files.push(p);
    }
  };
  await walk(dir);
  files.sort();

  const local = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(relative(dir, file).split(sep).join("/"));
    const data = await readFile(file);
    const packed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6); // UTF-8 names
    head.writeUInt16LE(8, 8); // deflate
    head.writeUInt16LE(0, 10);
    head.writeUInt16LE(0x21, 12); // 1980-01-01, fixed for reproducible zips
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(packed.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(name.length, 26);
    head.writeUInt16LE(0, 28);
    local.push(head, name, packed);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(0, 12);
    entry.writeUInt16LE(0x21, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, name);
    offset += head.length + name.length + packed.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, centralBuf, end]);
}

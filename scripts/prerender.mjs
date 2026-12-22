// Turns the single-page build into one real HTML file per page, so crawlers that
// don't run JavaScript see the content and each page has its own title.
// Runs after `vite build` and `vite build --ssr` (see package.json).
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { text } from "node:stream/consumers";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ssr = join(root, "dist-ssr");

const { ROUTES, SITE_URL, canonicalUrl, langOf, metaFor, otherLanguage, render } = await import(
  pathToFileURL(join(ssr, "entry-server.js")).href
);
const template = await readFile(join(dist, "app.html"), "utf8");

const escape = (s) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Replace exactly one match, or stop the build: a silent miss would ship wrong tags. */
function swap(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`prerender: ${pattern} not found in the page template`);
  return html.replace(pattern, () => value);
}

async function page(path) {
  const { title, description, noindex } = metaFor(path);
  const body = await text(await render(path));
  if (!body.includes("<h1")) throw new Error(`prerender: ${path} has no <h1>, so it rendered empty`);

  const url = canonicalUrl(path);
  // Both versions have to name each other and themselves, or Google ignores the tags.
  const other = otherLanguage(path);
  const versions = other ? [{ lang: langOf(path), path }, other] : [];
  const tags = noindex
    ? ['<meta name="robots" content="noindex" />']
    : [
        `<link rel="canonical" href="${url}" />`,
        ...versions.map((v) => `<link rel="alternate" hreflang="${v.lang}" href="${canonicalUrl(v.path)}" />`),
        '<meta property="og:type" content="website" />',
        '<meta property="og:site_name" content="RemoveMyID" />',
        `<meta property="og:title" content="${escape(title)}" />`,
        `<meta property="og:description" content="${escape(description)}" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="og:image" content="${SITE_URL}/logo.png" />`,
        '<meta name="twitter:card" content="summary" />',
      ];

  let html = swap(template, /<html lang="en">/, `<html lang="${langOf(path)}">`);
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${escape(title)}</title>\n    ${tags.join("\n    ")}`);
  html = swap(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escape(description)}" />`
  );
  return swap(html, /<div id="root"><\/div>/, `<div id="root" data-path="${path}">${body}</div>`);
}

async function write(file, content) {
  const target = join(dist, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
}

const paths = Object.keys(ROUTES);
const titles = new Set(paths.map((path) => ROUTES[path].title));
if (titles.size !== paths.length) throw new Error("prerender: two pages share a title");

for (const path of paths) {
  await write(path === "/" ? "index.html" : `${path.slice(1)}.html`, await page(path));
}
await write("404.html", await page("/404"));

const listed = paths.filter((path) => !ROUTES[path].noindex);
await write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map((path) => `  <url><loc>${canonicalUrl(path)}</loc></url>`).join("\n")}
</urlset>
`
);

await rm(ssr, { recursive: true, force: true });
console.log(`prerendered ${paths.length} pages, ${listed.length} in the sitemap`);

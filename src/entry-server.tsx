// Used only by scripts/prerender.mjs, at build time.
import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import App from "./App";

export { langOf, otherLanguage } from "./lib/i18n";
export { CHROME_STORE_URL, GITHUB_URL } from "./lib/links";
export { ROUTES, canonicalUrl, metaFor, SITE_URL } from "./lib/routes";

/** The finished HTML of one page as a Node stream, with lazy-loaded pages waited for. */
export async function render(path: string) {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
    {
      // Keep everything in place instead of moving large sections to the end of
      // the page for a script to put back: many crawlers don't run scripts.
      progressiveChunkSize: Number.POSITIVE_INFINITY,
      onError: (error) => {
        throw error;
      },
    }
  );
  return prelude;
}

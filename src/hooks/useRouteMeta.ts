import { useEffect } from "react";
import { langOf } from "../lib/i18n";
import { canonicalUrl, metaFor } from "../lib/routes";

/** Keeps one tag in <head> in step with the route; null removes it. */
function setTag(selector: string, tag: "meta" | "link", attrs: Record<string, string> | null) {
  let el = document.head.querySelector(selector);
  if (!attrs) return el?.remove();
  if (!el) {
    el = document.createElement(tag);
    document.head.append(el);
  }
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
}

/** Title, description, canonical and robots for client-side navigation. The build writes the same tags into each page's HTML. */
export function useRouteMeta(path: string) {
  useEffect(() => {
    const { title, description, noindex } = metaFor(path);
    document.title = title;
    document.documentElement.lang = langOf(path);
    setTag('meta[name="description"]', "meta", { name: "description", content: description });
    setTag('link[rel="canonical"]', "link", noindex ? null : { rel: "canonical", href: canonicalUrl(path) });
    setTag('meta[name="robots"]', "meta", noindex ? { name: "robots", content: "noindex" } : null);
  }, [path]);
}

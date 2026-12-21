import { useEffect } from "react";

/** Per-route <title> and meta description for this client-routed SPA. */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const previous = { title: document.title, description: meta?.getAttribute("content") ?? "" };
    document.title = title;
    meta?.setAttribute("content", description);
    return () => {
      document.title = previous.title;
      meta?.setAttribute("content", previous.description);
    };
  }, [title, description]);
}

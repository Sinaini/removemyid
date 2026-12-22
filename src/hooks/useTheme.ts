import { useEffect, useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// The inline script in index.html sets data-theme before first paint, so the
// attribute is the source of truth. Pre-rendered HTML can't know the visitor's
// theme and assumes dark; React corrects the toggle right after hydration.
const current = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
const onServer = (): Theme => "dark";

function toggleTheme() {
  const next: Theme = current() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
  listeners.forEach((listener) => listener());
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, onServer);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", theme === "dark" ? "#05070d" : "#ffffff");
  }, [theme]);

  return { theme, toggleTheme };
}

import { useEffect, useState, useSyncExternalStore } from "react";
import { watchForUpdate } from "../../lib/pwa/appUpdate";
import { useI18n } from "../../hooks/useI18n";

// Outside the component, so a change during the first render isn't missed.
const update = watchForUpdate(navigator.serviceWorker);

/**
 * Moves the page to a newly installed version. Reloads by itself while there is
 * nothing to lose, and asks once a file has been chosen or something typed.
 */
export default function UpdateNotice({ fileOpen }: { fileOpen: boolean }) {
  const ready = useSyncExternalStore(update.subscribe, update.isReady, () => false);
  const { t } = useI18n();
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    // The upload page keeps a chosen file to itself until "Continue", so watch
    // for the choosing. The click is the file picker opening.
    const onEvent = (event: Event) => {
      const { target } = event;
      const opensPicker = target instanceof HTMLInputElement && target.type === "file";
      if (event.type !== "click" || opensPicker) setTouched(true);
    };
    const events = ["input", "change", "drop", "click"];
    events.forEach((name) => document.addEventListener(name, onEvent, true));
    return () => events.forEach((name) => document.removeEventListener(name, onEvent, true));
  }, []);

  const hasWork = fileOpen || touched;
  useEffect(() => {
    if (ready && !hasWork) window.location.reload();
  }, [ready, hasWork]);

  if (!ready || !hasWork) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center justify-between gap-4 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
    >
      <p>
        {t("RemoveMyID was updated. Reload to use the latest detection. You’ll need to choose your file again and retype anything you entered.")}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="shrink-0 cursor-pointer rounded-lg bg-white px-3 py-1.5 font-medium text-slate-900 hover:bg-slate-200"
      >
        {t("Reload")}
      </button>
    </div>
  );
}

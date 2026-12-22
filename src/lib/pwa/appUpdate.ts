// Noticing that a newer version of the site has been installed.
//
// The service worker shows returning visitors the copy they saved last time and
// installs the new one behind it. Without this, that visit would redact a file
// with old detection and give no sign of it.

type WorkerContainer = Pick<ServiceWorkerContainer, "controller" | "addEventListener">;

export interface AppUpdate {
  isReady: () => boolean;
  subscribe: (listener: () => void) => () => void;
}

export function watchForUpdate(container: WorkerContainer | undefined): AppUpdate {
  let ready = false;
  const listeners = new Set<() => void>();
  // On a first visit the worker also takes control, but the page came straight
  // from the server and is already current.
  let hadWorker = Boolean(container?.controller);

  container?.addEventListener("controllerchange", () => {
    if (!hadWorker) {
      hadWorker = true;
      return;
    }
    ready = true;
    listeners.forEach((listener) => listener());
  });

  return {
    isReady: () => ready,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

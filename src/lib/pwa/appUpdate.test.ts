import { describe, expect, it, vi } from "vitest";
import { watchForUpdate } from "./appUpdate";

function fakeContainer(controlled: boolean) {
  const target = new EventTarget();
  return Object.assign(target, {
    controller: controlled ? ({} as ServiceWorker) : null,
    change: () => target.dispatchEvent(new Event("controllerchange")),
  });
}

describe("watchForUpdate", () => {
  it("reports a new worker replacing the old one", () => {
    const container = fakeContainer(true);
    const update = watchForUpdate(container);
    const listener = vi.fn();
    update.subscribe(listener);
    expect(update.isReady()).toBe(false);
    container.change();
    expect(update.isReady()).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("ignores the first install, then reports later updates", () => {
    const container = fakeContainer(false);
    const update = watchForUpdate(container);
    container.change();
    expect(update.isReady()).toBe(false);
    container.change();
    expect(update.isReady()).toBe(true);
  });

  it("does nothing where service workers are unavailable", () => {
    expect(watchForUpdate(undefined).isReady()).toBe(false);
  });
});

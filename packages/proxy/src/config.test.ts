import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "./config";

const dir = mkdtempSync(join(tmpdir(), "proxy-config-"));
const file = (name: string, content: string) => {
  writeFileSync(join(dir, name), content);
  return { HA_OPTIONS_PATH: join(dir, name) } as NodeJS.ProcessEnv;
};

describe("loadConfig", () => {
  it("reads the add-on's options", () => {
    const c = loadConfig(file("ok.json", JSON.stringify({ upstream: "mistral", always_redact: ["Noa", "נועה"], block_attachments: true })));
    expect(c.alwaysRedact).toEqual(["Noa", "נועה"]);
    expect(c.blockAttachments).toBe(true);
    expect(c.upstream).toBe("https://api.mistral.ai");
  });

  it("uses environment variables when there is no options file", () => {
    const c = loadConfig({ HA_OPTIONS_PATH: join(dir, "missing.json"), ALWAYS_REDACT: "Noa,Dana" } as NodeJS.ProcessEnv);
    expect(c.alwaysRedact).toEqual(["Noa", "Dana"]);
  });

  // Falling back to defaults here would send every listed name to the provider.
  it("refuses to start on options it can't use", () => {
    expect(() => loadConfig(file("bad.json", "{ nope"))).toThrow(/settings/);
    expect(() => loadConfig(file("list.json", "[]"))).toThrow(/settings/);
    expect(() => loadConfig({ HA_OPTIONS_PATH: dir } as NodeJS.ProcessEnv)).toThrow(/settings/);
  });
});

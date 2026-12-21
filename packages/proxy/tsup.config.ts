import { defineConfig } from "tsup";

// One self-contained file: the Docker image and the npm bin need no
// node_modules at runtime.
export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  target: "node20",
  platform: "node",
  clean: true,
  splitting: false,
  noExternal: [/.*/],
  banner: { js: "#!/usr/bin/env node" },
});

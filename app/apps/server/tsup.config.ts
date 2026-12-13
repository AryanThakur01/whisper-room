import { defineConfig } from "tsup";

// Bundles the server and the internal @whisper-room/protocol package into dist/.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "node",
  target: "node22",
  sourcemap: true,
  clean: true,
  noExternal: [/^@whisper-room\//],
});

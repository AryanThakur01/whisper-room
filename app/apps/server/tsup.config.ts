import { defineConfig } from "tsup";

// Bundles the relay and its migrate step, with the internal @whisper-room/protocol package, into dist/.
export default defineConfig({
  entry: ["src/index.ts", "src/migrate.ts"],
  format: ["esm"],
  platform: "node",
  target: "node22",
  sourcemap: true,
  clean: true,
  noExternal: [/^@whisper-room\//],
});

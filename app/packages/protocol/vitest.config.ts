import { defineConfig } from "vitest/config";

const testConfig = {
  setupFiles: ["./test/setup.ts"],
};

export default defineConfig({ test: testConfig });

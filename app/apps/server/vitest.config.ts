import { defineConfig } from "vitest/config";

const testConfig = {
  setupFiles: ["./test/support/setup.ts"],
};

export default defineConfig({ test: testConfig });

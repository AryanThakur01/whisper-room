import { defineConfig } from "vitest/config";

const testConfig = {
  globalSetup: ["./testing/push-schema.ts"],
  setupFiles: ["./testing/setup.ts"],
  // Every test file shares one test database, so files run one at a time.
  fileParallelism: false,
};

export default defineConfig({ test: testConfig });

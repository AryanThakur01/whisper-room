import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { configs } from "./src/configs/configs.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const src = fileURLToPath(new URL("./src", import.meta.url));
const DEFAULT_ENV = "development";
const devPort = Number(new URL(configs.development.appUrl).port);

// strictPort: share links use appUrl, so the dev server must not drift to another port.
const server = { port: devPort, strictPort: true };

const testConfig = {
  environment: "jsdom",
  setupFiles: ["./vitest.setup.ts"],
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, "").ENV || DEFAULT_ENV;
  if (!(env in configs)) {
    throw new Error(`ENV is "${env}"; expected one of: ${Object.keys(configs).join(", ")}`);
  }
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": src } },
    define: { "import.meta.env.ENV": JSON.stringify(env) },
    server,
    test: testConfig,
  };
});

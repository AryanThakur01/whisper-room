import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { configs } from "./src/configs/configs.ts";
import { securityHeaders } from "./src/configs/security-headers.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const src = fileURLToPath(new URL("./src", import.meta.url));
const DEFAULT_ENV = "development";
const devPort = Number(new URL(configs.development.appUrl).port);

const testConfig = {
  environment: "jsdom",
  setupFiles: ["./vitest.setup.ts"],
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, "").ENV || DEFAULT_ENV;
  if (!(env in configs)) {
    throw new Error(`ENV is "${env}"; expected one of: ${Object.keys(configs).join(", ")}`);
  }
  const config = configs[env as keyof typeof configs];
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": src } },
    define: { "import.meta.env.ENV": JSON.stringify(env) },
    // strictPort: share links use appUrl, so the dev server must not drift to another port.
    server: { port: devPort, strictPort: true, headers: securityHeaders(config, { dev: true }) },
    // Fonts stay separate files: inlined as data: URLs, the strict font-src 'self' would block them.
    build: {
      assetsInlineLimit: (file: string) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    },
    // Preview serves the production build, so it gets the production headers.
    preview: { headers: securityHeaders(config, { dev: false }) },
    test: testConfig,
  };
});

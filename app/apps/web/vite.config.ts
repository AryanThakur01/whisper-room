import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const src = fileURLToPath(new URL("./src", import.meta.url));

// In development the relay runs on :8080; the browser only talks to Vite.
const proxy = {
  "/api": "http://localhost:8080",
  "/socket.io": { target: "ws://localhost:8080", ws: true },
};

const testConfig = {
  environment: "jsdom",
  setupFiles: ["./test/setup.ts"],
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": src } },
  server: { proxy },
  test: testConfig,
});

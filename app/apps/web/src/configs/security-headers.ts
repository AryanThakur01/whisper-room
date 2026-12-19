import type { configs } from "./configs";

type AppConfig = (typeof configs)[keyof typeof configs];

/** The relay's address, and the same host as a WebSocket address (http→ws, https→wss). */
const relaySources = (relayUrl: string) => {
  const { origin, protocol } = new URL(relayUrl);
  return [origin, origin.replace(protocol, protocol === "https:" ? "wss:" : "ws:")];
};

/**
 * B31: the headers every page of the app is served with, by Vite in development and preview,
 * and by whichever host serves the build. Dev adds only what Vite's hot reload needs.
 */
function securityHeaders(config: AppConfig, { dev }: { dev: boolean }): Record<string, string> {
  const appWebSocket = new URL(config.appUrl).origin.replace(/^http/, "ws");
  const csp = [
    "default-src 'self'",
    // WebAssembly runs libsodium; dev also needs Vite's inline refresh script.
    `script-src 'self' 'wasm-unsafe-eval'${dev ? " 'unsafe-inline'" : ""}`,
    // Radix positions popups with inline style attributes.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    `connect-src 'self' ${[...relaySources(config.relayUrl), ...(dev ? [appWebSocket] : [])].join(" ")}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    // Two years; browsers ignore it on plain HTTP, so local development is unaffected.
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    // Chat links carry the chat id in the path; never hand it to another site.
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}

export { securityHeaders };

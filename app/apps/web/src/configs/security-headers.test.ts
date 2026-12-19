import { describe, expect, it } from "vitest";
import { configs } from "./configs";
import { securityHeaders } from "./security-headers";

const directives = (csp: string) =>
  Object.fromEntries(csp.split("; ").map((part) => [part.split(" ")[0], part.split(" ").slice(1)]));

describe("securityHeaders for a production build", () => {
  const headers = securityHeaders(configs.production, { dev: false });
  const csp = directives(headers["Content-Security-Policy"]!);

  it("runs only the app's own scripts, plus WebAssembly for the crypto", () => {
    expect(csp["script-src"]).toEqual(["'self'", "'wasm-unsafe-eval'"]);
  });

  it("connects only to the app and its relay, over HTTPS and WSS", () => {
    expect(csp["connect-src"]).toEqual([
      "'self'",
      "https://relay.whisper.aryanthakur.dev",
      "wss://relay.whisper.aryanthakur.dev",
    ]);
  });

  it("allows nothing else by default, and can't be framed", () => {
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["base-uri"]).toEqual(["'none'"]);
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("keeps chat links out of referrers and insists on HTTPS", () => {
    expect(headers["Referrer-Policy"]).toBe("no-referrer");
    expect(headers["Strict-Transport-Security"]).toMatch(/^max-age=\d+; includeSubDomains$/);
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
  });
});

describe("securityHeaders for the dev server", () => {
  it("lets Vite's hot reload in, against a local relay over plain HTTP", () => {
    const csp = directives(
      securityHeaders(configs.development, { dev: true })["Content-Security-Policy"]!,
    );
    expect(csp["script-src"]).toContain("'unsafe-inline'");
    expect(csp["connect-src"]).toEqual(
      expect.arrayContaining([
        "http://localhost:8080",
        "ws://localhost:8080",
        "ws://localhost:5173",
      ]),
    );
  });
});

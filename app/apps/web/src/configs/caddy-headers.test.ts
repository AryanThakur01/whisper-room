import { describe, expect, it } from "vitest";
import { caddyHeaders } from "./caddy-headers";

describe("caddyHeaders", () => {
  it("writes each header as one quoted line of a Caddy header block", () => {
    const block = caddyHeaders({
      "Content-Security-Policy": "default-src 'self'",
      "Referrer-Policy": "no-referrer",
    });
    expect(block).toBe(
      [
        "header {",
        `\tContent-Security-Policy "default-src 'self'"`,
        `\tReferrer-Policy "no-referrer"`,
        "}",
        "",
      ].join("\n"),
    );
  });

  it("escapes double quotes so a value can't break out of its line", () => {
    expect(caddyHeaders({ "X-Test": 'a "b"' })).toContain(`\tX-Test "a \\"b\\""`);
  });
});

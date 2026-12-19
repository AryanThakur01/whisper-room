/** Turns response headers into a Caddy `header` block, so the server sends what security-headers.ts says. */
function caddyHeaders(headers: Record<string, string>): string {
  const lines = Object.entries(headers).map(
    ([name, value]) => `\t${name} "${value.replaceAll('"', '\\"')}"`,
  );
  return ["header {", ...lines, "}", ""].join("\n");
}

export { caddyHeaders };

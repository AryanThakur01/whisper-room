// Writes the production security headers as a Caddy snippet: node scripts/caddy-headers.mjs <out-file>
import { writeFileSync } from "node:fs";
import { configs } from "../src/configs/configs.ts";
import { securityHeaders } from "../src/configs/security-headers.ts";
import { caddyHeaders } from "../src/configs/caddy-headers.ts";

const env = process.env.ENV || "production";
const out = process.argv[2];
if (!(env in configs))
  throw new Error(`ENV is "${env}"; expected one of: ${Object.keys(configs).join(", ")}`);
if (!out) throw new Error("Usage: node scripts/caddy-headers.mjs <out-file>");

writeFileSync(out, caddyHeaders(securityHeaders(configs[env], { dev: false })));
console.log(`Wrote ${env} security headers to ${out}`);

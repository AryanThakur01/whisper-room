import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { TokenHash } from "../../src/chats/token-hash";

const token = () => randomBytes(32).toString("base64url");

describe("TokenHash", () => {
  it("is the SHA-256 of the token's 32 bytes", () => {
    const sample = token();
    const expected = createHash("sha256").update(Buffer.from(sample, "base64url")).digest();
    expect(TokenHash.of(sample)).toEqual(expected);
  });

  it("is 32 bytes and differs for different tokens", () => {
    expect(TokenHash.of(token())).toHaveLength(32);
    expect(TokenHash.of(token())).not.toEqual(TokenHash.of(token()));
  });
});

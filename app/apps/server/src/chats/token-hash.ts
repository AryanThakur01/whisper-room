import { createHash } from "node:crypto";

/** SHA-256 of a participant token; the relay stores only this, never the token. */
export class TokenHash {
  static of(token: string): Buffer {
    const bytes = Buffer.from(token, "base64url");
    return createHash("sha256").update(bytes).digest();
  }
}

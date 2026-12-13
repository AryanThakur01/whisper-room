import { CryptoError } from "./errors";
import { Sodium } from "./sodium";

/** Byte array helpers: randomness, encodings, comparison and validation. */
export class Bytes {
  static random(length: number): Uint8Array {
    return Sodium.lib.randombytes_buf(length);
  }

  static concat(...parts: Uint8Array[]): Uint8Array {
    const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
    const joined = new Uint8Array(totalLength);

    let offset = 0;
    for (const part of parts) {
      joined.set(part, offset);
      offset += part.length;
    }
    return joined;
  }

  /** Constant-time comparison, so timing never reveals where two values differ. */
  static equal(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) return false;
    return Sodium.lib.memcmp(a, b);
  }

  static assertLength(bytes: Uint8Array, expected: number, label: string): void {
    if (bytes.length === expected) return;
    throw new CryptoError(`${label} must be ${expected} bytes, got ${bytes.length}`);
  }

  static toBase64Url(bytes: Uint8Array): string {
    const variant = Sodium.lib.base64_variants.URLSAFE_NO_PADDING;
    return Sodium.lib.to_base64(bytes, variant);
  }

  static fromBase64Url(text: string): Uint8Array {
    const variant = Sodium.lib.base64_variants.URLSAFE_NO_PADDING;

    try {
      return Sodium.lib.from_base64(text, variant);
    } catch {
      throw new CryptoError("Invalid base64url");
    }
  }

  /** Decodes base64url and checks the result is exactly `length` bytes. */
  static fromBase64UrlOfLength(text: string, length: number, label: string): Uint8Array {
    const bytes = Bytes.fromBase64Url(text);
    Bytes.assertLength(bytes, length, label);
    return bytes;
  }

  static toHex(bytes: Uint8Array): string {
    return Sodium.lib.to_hex(bytes);
  }

  static fromHex(hex: string): Uint8Array {
    return Sodium.lib.from_hex(hex);
  }

  /** Needs no libsodium, so it is safe for constants created at import time. */
  static fromUtf8(text: string): Uint8Array {
    return new TextEncoder().encode(text);
  }
}

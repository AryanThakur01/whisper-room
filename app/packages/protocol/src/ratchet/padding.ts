import { CryptoError, Sodium } from "../crypto";

/** ISO/IEC 7816-4 padding, so ciphertext length reveals only a 256-byte range. */
export class Padding {
  static readonly BLOCK_SIZE = 256;

  static pad(plaintext: Uint8Array): Uint8Array {
    return Sodium.lib.pad(plaintext, Padding.BLOCK_SIZE);
  }

  static unpad(padded: Uint8Array): Uint8Array {
    try {
      return Sodium.lib.unpad(padded, Padding.BLOCK_SIZE);
    } catch {
      throw new CryptoError("Invalid padding");
    }
  }
}

import { Sodium } from "./sodium";

/** SHA-2 hashes: SHA-256 for fingerprints, SHA-512 for safety codes. */
export class Hash {
  static sha256(data: Uint8Array): Uint8Array {
    return Sodium.lib.crypto_hash_sha256(data);
  }

  static sha512(data: Uint8Array): Uint8Array {
    return Sodium.lib.crypto_hash_sha512(data);
  }
}

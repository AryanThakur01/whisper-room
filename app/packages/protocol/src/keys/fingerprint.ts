import { Bytes, CryptoError, Hash } from "../crypto";

/** The host identity's fingerprint, carried in the share link after `#`. */
export class Fingerprint {
  static readonly LENGTH = 16;

  static of(identityKey: Uint8Array): string {
    const digest = Hash.sha256(identityKey);
    return Bytes.toBase64Url(digest.subarray(0, Fingerprint.LENGTH));
  }

  static matches(identityKey: Uint8Array, fingerprint: string): boolean {
    const expected = Hash.sha256(identityKey).subarray(0, Fingerprint.LENGTH);

    try {
      return Bytes.equal(expected, Bytes.fromBase64Url(fingerprint));
    } catch (error) {
      if (error instanceof CryptoError) return false;
      throw error;
    }
  }
}

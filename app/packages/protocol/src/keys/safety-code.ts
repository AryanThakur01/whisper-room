import { Bytes, Hash } from "../crypto";

const CONTEXT = Bytes.fromUtf8("WR_Safety_v1");
const IDENTITY_KEY_LENGTH = 32;
// Technical design section 8: 12 chunks of 5 bytes, each shown as 5 digits.
const GROUPS = 12;
const BYTES_PER_GROUP = 5;
const DIGITS_PER_GROUP = 5;

/** The code both people compare outside the app; it matches only if neither key was swapped. */
export class SafetyCode {
  private constructor(readonly groups: readonly string[]) {}

  /** Order doesn't matter: the keys are sorted, so both sides get the same code. */
  static of(keyA: Uint8Array, keyB: Uint8Array): SafetyCode {
    Bytes.assertLength(keyA, IDENTITY_KEY_LENGTH, "Identity key");
    Bytes.assertLength(keyB, IDENTITY_KEY_LENGTH, "Identity key");
    const [first, second] = SafetyCode.compare(keyA, keyB) <= 0 ? [keyA, keyB] : [keyB, keyA];
    const digest = Hash.sha512(Bytes.concat(CONTEXT, first, second));

    const groups = Array.from({ length: GROUPS }, (_, index) => {
      const chunk = digest.subarray(index * BYTES_PER_GROUP, (index + 1) * BYTES_PER_GROUP);
      // 5 bytes fit exactly in a JavaScript number (2^40 < 2^53).
      const value = chunk.reduce((total, byte) => total * 256 + byte, 0);
      return String(value % 10 ** DIGITS_PER_GROUP).padStart(DIGITS_PER_GROUP, "0");
    });
    return new SafetyCode(groups);
  }

  toString(): string {
    return this.groups.join(" ");
  }

  /** Byte by byte, like sorting the keys as raw bytes. */
  private static compare(a: Uint8Array, b: Uint8Array): number {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i]! - b[i]!;
    }
    return 0;
  }
}

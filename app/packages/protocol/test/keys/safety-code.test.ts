import { describe, expect, it } from "vitest";
import { CryptoError, Ed25519KeyPair, SafetyCode } from "../../src";

const range = (start: number) => Uint8Array.from({ length: 32 }, (_, i) => start + i);

describe("SafetyCode", () => {
  it("matches a vector computed independently (Python hashlib)", () => {
    const code = SafetyCode.of(range(200), range(1));
    expect(code.groups.join(" ")).toBe(
      "74022 98170 26085 42424 17508 45111 34933 82370 42773 23366 51068 42319",
    );
  });

  it("is the same whichever side computes it", () => {
    const host = Ed25519KeyPair.generate().publicKey;
    const guest = Ed25519KeyPair.generate().publicKey;
    expect(SafetyCode.of(host, guest).toString()).toBe(SafetyCode.of(guest, host).toString());
  });

  it("changes when either key is different, as when someone swaps a key", () => {
    const host = Ed25519KeyPair.generate().publicKey;
    const guest = Ed25519KeyPair.generate().publicKey;
    const intruder = Ed25519KeyPair.generate().publicKey;
    expect(SafetyCode.of(host, intruder).toString()).not.toBe(
      SafetyCode.of(host, guest).toString(),
    );
  });

  it("is 12 groups of 5 digits", () => {
    const code = SafetyCode.of(range(1), range(100));
    expect(code.groups).toHaveLength(12);
    code.groups.forEach((group) => expect(group).toMatch(/^\d{5}$/));
    expect(code.toString()).toMatch(/^(\d{5} ){11}\d{5}$/);
  });

  it("refuses a key of the wrong length", () => {
    expect(() => SafetyCode.of(range(1).subarray(0, 31), range(100))).toThrow(CryptoError);
  });
});

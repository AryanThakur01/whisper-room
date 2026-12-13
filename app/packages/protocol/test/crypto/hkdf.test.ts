import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, Hkdf } from "../../src";

/** Builds the byte run start, start+1, ... used by RFC 5869 test case 2. */
const sequence = (start: number, length: number) =>
  Uint8Array.from({ length }, (_, index) => start + index);

describe("Hkdf (RFC 5869)", () => {
  it("matches test case 1: basic", () => {
    const params = {
      ikm: new Uint8Array(22).fill(0x0b),
      salt: Bytes.fromHex("000102030405060708090a0b0c"),
      info: Bytes.fromHex("f0f1f2f3f4f5f6f7f8f9"),
      length: 42,
    };
    const prk = "077709362c2e32df0ddc3f0dc47bba6390b6c73bb50f9c3122ec844ad7c2b3e5";
    const okm =
      "3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865";

    expect(Bytes.toHex(Hkdf.extract(params.salt, params.ikm))).toBe(prk);
    expect(Bytes.toHex(Hkdf.derive(params))).toBe(okm);
  });

  it("matches test case 2: long inputs and outputs", () => {
    const params = {
      ikm: sequence(0x00, 80),
      salt: sequence(0x60, 80),
      info: sequence(0xb0, 80),
      length: 82,
    };
    const okm =
      "b11e398dc80327a1c8e7f78c596a49344f012eda2d4efad8a050cc4c19afa97c" +
      "59045a99cac7827271cb41c65e590e09da3275600c2f09b8367793a9aca3db71" +
      "cc30c58179ec3e87c14c01d5c1f3434f1d87";

    expect(Bytes.toHex(Hkdf.derive(params))).toBe(okm);
  });

  it("matches test case 3: empty salt and info", () => {
    const params = {
      ikm: new Uint8Array(22).fill(0x0b),
      salt: new Uint8Array(0),
      info: new Uint8Array(0),
      length: 42,
    };
    const okm =
      "8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8";

    expect(Bytes.toHex(Hkdf.derive(params))).toBe(okm);
  });

  it("rejects output longer than 255 hash lengths", () => {
    const prk = new Uint8Array(32);
    const tooLong = 255 * 32 + 1;

    expect(() => Hkdf.expand(prk, new Uint8Array(0), tooLong)).toThrow(CryptoError);
  });
});

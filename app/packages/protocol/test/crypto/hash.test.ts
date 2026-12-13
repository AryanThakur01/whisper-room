import { describe, expect, it } from "vitest";
import { Bytes, Hash } from "../../src";

const abc = Bytes.fromUtf8("abc");

describe("Hash", () => {
  it("computes SHA-256 (FIPS 180-2 'abc' vector)", () => {
    const expected = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    expect(Bytes.toHex(Hash.sha256(abc))).toBe(expected);
  });

  it("computes SHA-512 (FIPS 180-2 'abc' vector)", () => {
    const expected =
      "ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a" +
      "2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f";

    expect(Bytes.toHex(Hash.sha512(abc))).toBe(expected);
  });
});

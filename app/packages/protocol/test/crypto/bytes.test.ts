import { describe, expect, it } from "vitest";
import { Bytes, CryptoError } from "../../src";

describe("Bytes", () => {
  it("generates random bytes of the requested length", () => {
    const first = Bytes.random(32);
    const second = Bytes.random(32);

    expect(first).toHaveLength(32);
    expect(Bytes.equal(first, second)).toBe(false);
  });

  it("round-trips base64url without padding", () => {
    const bytes = Bytes.fromHex("fbff00ff");
    const encoded = Bytes.toBase64Url(bytes);

    expect(encoded).toBe("-_8A_w");
    expect(Bytes.fromBase64Url(encoded)).toEqual(bytes);
  });

  it("rejects invalid base64url", () => {
    expect(() => Bytes.fromBase64Url("not base64!")).toThrow(CryptoError);
  });

  it("round-trips hex", () => {
    const hex = "00ff10ab";

    expect(Bytes.toHex(Bytes.fromHex(hex))).toBe(hex);
  });

  it("encodes UTF-8 text", () => {
    expect(Bytes.toHex(Bytes.fromUtf8("WR"))).toBe("5752");
  });

  it("concatenates byte arrays in order", () => {
    const joined = Bytes.concat(Bytes.fromHex("01"), Bytes.fromHex("0203"), Bytes.fromHex(""));

    expect(Bytes.toHex(joined)).toBe("010203");
  });

  it("compares byte arrays", () => {
    const bytes = Bytes.fromHex("0102");

    expect(Bytes.equal(bytes, Bytes.fromHex("0102"))).toBe(true);
    expect(Bytes.equal(bytes, Bytes.fromHex("0103"))).toBe(false);
    expect(Bytes.equal(bytes, Bytes.fromHex("010203"))).toBe(false);
  });

  it("rejects bytes of the wrong length", () => {
    const bytes = Bytes.random(16);

    expect(() => Bytes.assertLength(bytes, 32, "key")).toThrow(CryptoError);
    expect(() => Bytes.assertLength(bytes, 16, "key")).not.toThrow();
  });
});

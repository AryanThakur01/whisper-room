import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, Padding } from "../../src";

describe("Padding", () => {
  it("pads to the next multiple of 256 bytes", () => {
    expect(Padding.pad(new Uint8Array(0))).toHaveLength(256);
    expect(Padding.pad(new Uint8Array(255))).toHaveLength(256);
    expect(Padding.pad(new Uint8Array(300))).toHaveLength(512);
  });

  it("adds a whole block when the length is already a multiple", () => {
    expect(Padding.pad(new Uint8Array(256))).toHaveLength(512);
  });

  it("removes exactly the padding it added", () => {
    const samples = [0, 1, 255, 256, 257, 4000].map((length) => Bytes.random(length));

    samples.forEach((bytes) => expect(Padding.unpad(Padding.pad(bytes))).toEqual(bytes));
  });

  it("rejects input that is not padded", () => {
    expect(() => Padding.unpad(new Uint8Array(256))).toThrow(CryptoError);
  });
});

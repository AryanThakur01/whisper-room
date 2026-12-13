import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, X3dhHeader } from "../../src";

const headerJson = {
  identityKey: Bytes.toBase64Url(Bytes.random(32)),
  ephemeralKey: Bytes.toBase64Url(Bytes.random(32)),
  signedPreKeyId: 1,
  oneTimePreKeyId: 1,
};

describe("X3dhHeader", () => {
  it("survives a round trip through JSON", () => {
    const wireText = JSON.stringify(headerJson);

    expect(X3dhHeader.fromJSON(JSON.parse(wireText)).toJSON()).toEqual(headerJson);
  });

  it("round-trips a header without a one-time prekey", () => {
    const { oneTimePreKeyId: _unused, ...withoutOneTimeKey } = headerJson;
    const header = X3dhHeader.fromJSON(withoutOneTimeKey);

    expect(header.oneTimePreKeyId).toBeNull();
    expect(header.toJSON()).toEqual(withoutOneTimeKey);
  });

  it("rejects keys of the wrong length", () => {
    const shortKey = Bytes.toBase64Url(Bytes.random(31));
    const badHeader = { ...headerJson, ephemeralKey: shortKey };

    expect(() => X3dhHeader.fromJSON(badHeader)).toThrow(CryptoError);
  });
});

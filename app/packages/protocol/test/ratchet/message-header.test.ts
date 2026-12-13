import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, MessageHeader } from "../../src";

describe("MessageHeader", () => {
  it("encodes as ratchet key, previous chain length and message number", () => {
    const ratchetKey = Bytes.random(32);
    const header = new MessageHeader({ ratchetKey, previousChainLength: 2, messageNumber: 258 });
    const counters = Bytes.fromHex("00000002" + "00000102");

    expect(header.toBytes()).toEqual(Bytes.concat(ratchetKey, counters));
  });

  it("survives a round trip through JSON in the API spec's shape", () => {
    const ratchetKey = Bytes.random(32);
    const header = new MessageHeader({ ratchetKey, previousChainLength: 1, messageNumber: 3 });
    const json = header.toJSON();

    expect(json).toEqual({ dh: Bytes.toBase64Url(ratchetKey), pn: 1, n: 3 });
    expect(MessageHeader.fromJSON(json)).toEqual(header);
  });

  it("rejects a ratchet key of the wrong length", () => {
    const json = { dh: Bytes.toBase64Url(Bytes.random(31)), pn: 0, n: 0 };

    expect(() => MessageHeader.fromJSON(json)).toThrow(CryptoError);
  });

  it("rejects counters that are not 32-bit unsigned integers", () => {
    const dh = Bytes.toBase64Url(Bytes.random(32));
    const invalidCounters = [-1, 1.5, 2 ** 32];

    invalidCounters.forEach((counter) => {
      expect(() => MessageHeader.fromJSON({ dh, pn: counter, n: 0 })).toThrow(CryptoError);
      expect(() => MessageHeader.fromJSON({ dh, pn: 0, n: counter })).toThrow(CryptoError);
    });
  });
});

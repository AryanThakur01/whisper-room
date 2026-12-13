import { describe, expect, it } from "vitest";
import { Bytes, MessageHeader } from "../../src";

describe("MessageHeader", () => {
  it("encodes as ratchet key, previous chain length and message number", () => {
    const ratchetKey = Bytes.random(32);
    const header = new MessageHeader({ ratchetKey, previousChainLength: 2, messageNumber: 258 });
    const counters = Bytes.fromHex("00000002" + "00000102");

    expect(header.toBytes()).toEqual(Bytes.concat(ratchetKey, counters));
  });
});

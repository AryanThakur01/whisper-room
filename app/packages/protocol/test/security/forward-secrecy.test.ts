import { describe, expect, it } from "vitest";
import { Bytes, CryptoError } from "../../src";
import { createSessionPair } from "../ratchet/session-pair";

const text = (value: string) => Bytes.fromUtf8(value);

describe("Forward secrecy", () => {
  it("a stolen state cannot decrypt messages that were already read, in any order", () => {
    const { guest, host } = createSessionPair();
    const recorded = ["one", "two", "three"].map((line) => guest.encrypt(text(line)));
    [2, 0, 1].forEach((index) => host.decrypt(recorded[index]!));

    const stolen = host.snapshot();

    recorded.forEach((message) => expect(() => stolen.decrypt(message)).toThrow(CryptoError));
  });

  it("a stolen state cannot decrypt messages from earlier turns", () => {
    const { guest, host } = createSessionPair();
    const earlyTurn = guest.encrypt(text("early"));
    host.decrypt(earlyTurn);
    guest.decrypt(host.encrypt(text("reply")));
    host.decrypt(guest.encrypt(text("later")));

    const stolen = host.snapshot();

    expect(() => stolen.decrypt(earlyTurn)).toThrow(CryptoError);
  });
});

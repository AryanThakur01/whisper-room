import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, DoubleRatchet } from "../../src";
import { createSessionPair } from "./session-pair";

const text = (value: string) => Bytes.fromUtf8(value);
const read = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** Saves and reloads a ratchet the way storage would: through JSON text. */
const reload = (ratchet: DoubleRatchet) =>
  DoubleRatchet.restore(JSON.parse(JSON.stringify(ratchet.export())));

describe("DoubleRatchet export and restore", () => {
  it("lets a restored guest keep talking mid-conversation, both ways", () => {
    const { guest, host } = createSessionPair();
    host.decrypt(guest.encrypt(text("hi")));
    guest.decrypt(host.encrypt(text("hello")));

    const restoredGuest = reload(guest);
    expect(read(host.decrypt(restoredGuest.encrypt(text("still here"))))).toBe("still here");
    expect(read(restoredGuest.decrypt(host.encrypt(text("me too"))))).toBe("me too");
  });

  it("lets a restored host keep talking too", () => {
    const { guest, host } = createSessionPair();
    host.decrypt(guest.encrypt(text("hi")));
    const restoredHost = reload(host);
    expect(read(guest.decrypt(restoredHost.encrypt(text("hello"))))).toBe("hello");
    expect(read(restoredHost.decrypt(guest.encrypt(text("again"))))).toBe("again");
  });

  it("keeps keys for messages that haven't arrived yet", () => {
    const { guest, host } = createSessionPair();
    const late = guest.encrypt(text("late"));
    host.decrypt(guest.encrypt(text("early")));
    expect(read(reload(host).decrypt(late))).toBe("late");
  });

  it("still refuses a message it already decrypted before saving", () => {
    const { guest, host } = createSessionPair();
    const message = guest.encrypt(text("once"));
    host.decrypt(message);
    expect(() => reload(host).decrypt(message)).toThrow();
  });

  it("refuses a record with a key of the wrong length", () => {
    const { guest } = createSessionPair();
    const saved = guest.export();
    const broken = { ...saved, state: { ...saved.state, rootKey: "abc" } };
    expect(() => DoubleRatchet.restore(broken)).toThrow(CryptoError);
  });
});

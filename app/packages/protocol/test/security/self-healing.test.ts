import { describe, expect, it } from "vitest";
import { Bytes, CryptoError } from "../../src";
import { createSessionPair } from "../ratchet/session-pair";

const text = (value: string) => Bytes.fromUtf8(value);

describe("Self-healing after a stolen state (post-compromise security)", () => {
  it("the thief reads along only until the next full round trip", () => {
    const { guest, host } = createSessionPair();
    host.decrypt(guest.encrypt(text("hi")));
    const stolen = host.snapshot();

    host.decrypt(guest.encrypt(text("same turn")));
    guest.decrypt(host.encrypt(text("reply")));
    const beforeHealing = guest.encrypt(text("before healing"));
    host.decrypt(beforeHealing);
    guest.decrypt(host.encrypt(text("host's fresh ratchet key")));
    const afterHealing = guest.encrypt(text("after healing"));
    host.decrypt(afterHealing);

    expect(stolen.snapshot().decrypt(beforeHealing)).toEqual(text("before healing"));
    expect(() => stolen.snapshot().decrypt(afterHealing)).toThrow(CryptoError);
  });

  it("the thief cannot follow the conversation once both sides have ratcheted", () => {
    const { guest, host } = createSessionPair();
    host.decrypt(guest.encrypt(text("hi")));
    const stolen = host.snapshot();

    for (let turn = 0; turn < 3; turn++) {
      guest.decrypt(host.encrypt(text(`host ${turn}`)));
      host.decrypt(guest.encrypt(text(`guest ${turn}`)));
    }
    const latest = guest.encrypt(text("private"));

    expect(() => stolen.decrypt(latest)).toThrow(CryptoError);
  });
});

import { describe, expect, it } from "vitest";
import { Bytes, Hkdf, Hmac, RatchetKdf } from "../../src";

describe("RatchetKdf", () => {
  it("steps the root chain with HKDF salted by the root key", () => {
    const rootKey = Bytes.random(32);
    const dhOutput = Bytes.random(32);
    const params = {
      ikm: dhOutput,
      salt: rootKey,
      info: Bytes.fromUtf8("WR_Ratchet_v1"),
      length: 64,
    };
    const expected = Hkdf.derive(params);

    const step = RatchetKdf.rootStep(rootKey, dhOutput);

    expect(step.rootKey).toEqual(expected.subarray(0, 32));
    expect(step.chainKey).toEqual(expected.subarray(32, 64));
  });

  it("steps a sending or receiving chain with HMAC constants 0x01 and 0x02", () => {
    const chainKey = Bytes.random(32);

    const step = RatchetKdf.chainStep(chainKey);

    expect(step.messageKey).toEqual(Hmac.sha256(chainKey, Uint8Array.of(0x01)));
    expect(step.chainKey).toEqual(Hmac.sha256(chainKey, Uint8Array.of(0x02)));
  });

  it("expands a message key into a cipher key and a nonce", () => {
    const messageKey = Bytes.random(32);
    const params = {
      ikm: messageKey,
      salt: new Uint8Array(32),
      info: Bytes.fromUtf8("WR_Msg_v1"),
      length: 56,
    };
    const expected = Hkdf.derive(params);

    const secrets = RatchetKdf.messageSecrets(messageKey);

    expect(secrets.key).toEqual(expected.subarray(0, 32));
    expect(secrets.nonce).toEqual(expected.subarray(32, 56));
  });
});

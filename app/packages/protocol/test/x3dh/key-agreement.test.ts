import { describe, expect, it } from "vitest";
import { Bytes, Hkdf, KeyAgreement } from "../../src";

describe("KeyAgreement", () => {
  it("derives the shared key with HKDF over 0xFF padding and the DH outputs", () => {
    const dhOutputs = [Bytes.random(32), Bytes.random(32), Bytes.random(32)];
    const params = {
      ikm: Bytes.concat(new Uint8Array(32).fill(0xff), ...dhOutputs),
      salt: new Uint8Array(32),
      info: Bytes.fromUtf8("WR_X3DH_v1"),
      length: 32,
    };

    expect(KeyAgreement.sharedKey(dhOutputs)).toEqual(Hkdf.derive(params));
  });

  it("binds both identities into the associated data, guest first", () => {
    const guestIdentity = Bytes.random(32);
    const hostIdentity = Bytes.random(32);
    const expected = Bytes.concat(guestIdentity, hostIdentity);

    expect(KeyAgreement.associatedData(guestIdentity, hostIdentity)).toEqual(expected);
  });
});

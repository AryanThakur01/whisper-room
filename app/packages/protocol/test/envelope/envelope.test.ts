import { describe, expect, it } from "vitest";
import {
  Bytes,
  CryptoError,
  DoubleRatchet,
  Envelope,
  HostKeys,
  X3dhInitiator,
  X3dhResponder,
} from "../../src";
import { createSessionPair } from "../ratchet/session-pair";

const text = (value: string) => Bytes.fromUtf8(value);

/** Sends an envelope through JSON text and back, as the relay would. */
const overTheWire = (envelope: Envelope) => Envelope.fromJSON(JSON.parse(JSON.stringify(envelope)));

describe("Envelope", () => {
  it("carries a message across the wire to the other side", () => {
    const { guest, host } = createSessionPair();
    const envelope = new Envelope(guest.encrypt(text("hi")));

    expect(host.decrypt(overTheWire(envelope).message)).toEqual(text("hi"));
  });

  it("uses the API spec's field names and leaves out x3dh when there is none", () => {
    const { guest } = createSessionPair();
    const json = new Envelope(guest.encrypt(text("hi"))).toJSON();

    expect(Object.keys(json)).toEqual(["header", "ciphertext"]);
    expect(Object.keys(json.header)).toEqual(["dh", "pn", "n"]);
  });

  it("carries the X3DH header on the guest's first message, so the host can join", () => {
    const hostKeys = HostKeys.generate();
    const handshake = X3dhInitiator.start(hostKeys.toBundle(), hostKeys.fingerprint);
    const guest = DoubleRatchet.initiator(handshake);
    const sent = new Envelope(guest.encrypt(text("hi")), handshake.header);

    const received = overTheWire(sent);
    const host = DoubleRatchet.responder(X3dhResponder.accept(hostKeys, received.x3dh!));

    expect(received.toJSON()).toEqual(sent.toJSON());
    expect(host.decrypt(received.message)).toEqual(text("hi"));
  });

  it("rejects ciphertext that is not valid base64url", () => {
    const { guest } = createSessionPair();
    const json = new Envelope(guest.encrypt(text("hi"))).toJSON();

    expect(() => Envelope.fromJSON({ ...json, ciphertext: "%%%" })).toThrow(CryptoError);
  });
});

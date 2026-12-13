import { expect } from "vitest";
import { Bytes, CryptoError, type DoubleRatchet, Envelope, type EnvelopeJson } from "../../src";
import { createSessionPair } from "../ratchet/session-pair";

/** A chat whose messages always travel as envelope JSON, the way an attacker on the relay sees them. */
export class WireSession {
  private constructor(
    readonly guest: DoubleRatchet,
    readonly host: DoubleRatchet,
  ) {}

  static start(): WireSession {
    const { guest, host } = createSessionPair();
    return new WireSession(guest, host);
  }

  send(sender: DoubleRatchet, text: string): EnvelopeJson {
    const message = sender.encrypt(Bytes.fromUtf8(text));
    return new Envelope(message).toJSON();
  }

  receive(receiver: DoubleRatchet, json: EnvelopeJson): string {
    const plaintext = receiver.decrypt(Envelope.fromJSON(json).message);
    return new TextDecoder().decode(plaintext);
  }

  /** Asserts the envelope is rejected with a crypto error and the receiver can still chat. */
  expectRejected(receiver: DoubleRatchet, json: EnvelopeJson): void {
    expect(() => this.receive(receiver, json)).toThrow(CryptoError);

    const sender = receiver === this.host ? this.guest : this.host;
    expect(this.receive(receiver, this.send(sender, "still working"))).toBe("still working");
  }
}

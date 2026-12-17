import {
  DoubleRatchet,
  Envelope,
  PreKeyBundle,
  X3dhInitiator,
  type EnvelopeJson,
  type HostKeys,
} from "@whisper-room/protocol";
import { Payload, type ChatPayload } from "./payload";

/** Plays the guest in tests: a real handshake against the host's keys, then encrypted messages. */
class GuestMessages {
  private readonly session: DoubleRatchet;
  private readonly handshake;
  private sentFirst = false;

  constructor(hostKeys: HostKeys) {
    const bundle = PreKeyBundle.fromJSON(hostKeys.toBundle().toJSON());
    this.handshake = X3dhInitiator.start(bundle, hostKeys.fingerprint);
    this.session = DoubleRatchet.initiator(this.handshake);
  }

  /** The first envelope carries the X3DH header; later ones don't. */
  next(payload: ChatPayload): EnvelopeJson {
    const message = this.session.encrypt(Payload.encode(payload));
    const header = this.sentFirst ? null : this.handshake.header;
    this.sentFirst = true;
    return new Envelope(message, header).toJSON();
  }
}

export { GuestMessages };

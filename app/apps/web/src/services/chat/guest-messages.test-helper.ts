import {
  DoubleRatchet,
  Envelope,
  PreKeyBundle,
  X3dhInitiator,
  type BundleJson,
  type EnvelopeJson,
  type HostKeys,
} from "@whisper-room/protocol";
import { Payload, type ChatPayload } from "./payload";

/** Plays the guest in tests: a real handshake against the host's keys, then encrypted messages. */
class GuestMessages {
  private readonly session: DoubleRatchet;
  private readonly handshake;
  private sentFirst = false;

  constructor(bundle: BundleJson, fingerprint: string) {
    this.handshake = X3dhInitiator.start(PreKeyBundle.fromJSON(bundle), fingerprint);
    this.session = DoubleRatchet.initiator(this.handshake);
  }

  static for(hostKeys: HostKeys): GuestMessages {
    return new GuestMessages(hostKeys.toBundle().toJSON(), hostKeys.fingerprint);
  }

  /** The first envelope carries the X3DH header; later ones don't. */
  next(payload: ChatPayload): EnvelopeJson {
    const message = this.session.encrypt(Payload.encode(payload));
    const header = this.sentFirst ? null : this.handshake.header;
    this.sentFirst = true;
    return new Envelope(message, header).toJSON();
  }

  /** Decrypts what the host sent back. */
  read(json: EnvelopeJson): ChatPayload {
    const envelope = Envelope.fromJSON(json);
    return Payload.decode(this.session.decrypt(envelope.message));
  }
}

export { GuestMessages };

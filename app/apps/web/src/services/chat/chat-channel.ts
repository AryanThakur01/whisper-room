import {
  DoubleRatchet,
  Envelope,
  X3dhResponder,
  type EnvelopeJson,
  type HostKeys,
} from "@whisper-room/protocol";
import { Payload, type ChatPayload } from "./payload";

/** One chat's encryption, for either side: encrypts what this tab sends, decrypts what arrives. */
class ChatChannel {
  private constructor(
    private ratchet: DoubleRatchet | null,
    private readonly hostKeys: HostKeys | null,
  ) {}

  /** The host's ratchet starts from the guest's first envelope, which carries the handshake. */
  static forHost(hostKeys: HostKeys): ChatChannel {
    return new ChatChannel(null, hostKeys);
  }

  /** The guest's ratchet is ready as soon as their handshake is done. */
  static forGuest(ratchet: DoubleRatchet): ChatChannel {
    return new ChatChannel(ratchet, null);
  }

  send(payload: ChatPayload): EnvelopeJson {
    if (!this.ratchet) throw new Error("The host can't send before the guest's first message");
    const message = this.ratchet.encrypt(Payload.encode(payload));
    return new Envelope(message).toJSON();
  }

  receive(json: EnvelopeJson): ChatPayload {
    const envelope = Envelope.fromJSON(json);
    const ratchet = this.ratchet ?? this.accept(envelope);
    const payload = Payload.decode(ratchet.decrypt(envelope.message));
    this.ratchet = ratchet;
    return payload;
  }

  private accept(envelope: Envelope): DoubleRatchet {
    if (!this.hostKeys || !envelope.x3dh) {
      throw new Error("The guest's first message must carry the handshake");
    }
    const handshake = X3dhResponder.accept(this.hostKeys, envelope.x3dh);
    return DoubleRatchet.responder(handshake);
  }
}

export { ChatChannel };

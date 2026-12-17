import {
  DoubleRatchet,
  Envelope,
  X3dhResponder,
  type EnvelopeJson,
  type HostKeys,
} from "@whisper-room/protocol";
import { Payload, type ChatPayload } from "./payload";

/** The host's side of a chat: finishes the handshake from the guest's first envelope, then decrypts. */
class HostSession {
  private session: DoubleRatchet | null = null;

  constructor(private readonly hostKeys: HostKeys) {}

  receive(json: EnvelopeJson): ChatPayload {
    const envelope = Envelope.fromJSON(json);
    const session = this.session ?? this.accept(envelope);
    const payload = Payload.decode(session.decrypt(envelope.message));
    this.session = session;
    return payload;
  }

  private accept(envelope: Envelope): DoubleRatchet {
    if (!envelope.x3dh) throw new Error("The guest's first message must carry the handshake");
    const handshake = X3dhResponder.accept(this.hostKeys, envelope.x3dh);
    return DoubleRatchet.responder(handshake);
  }
}

export { HostSession };

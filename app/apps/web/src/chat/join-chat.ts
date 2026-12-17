import {
  DoubleRatchet,
  Envelope,
  PreKeyBundle,
  X3dhInitiator,
  type EnvelopeJson,
  type GetBundleRequest,
  type GetBundleResult,
} from "@whisper-room/protocol";
import { ParticipantToken } from "./participant-token";
import { Payload } from "./payload";
import type { Invite } from "./share-link";

// Names arrive in slice 6; an empty name shows as "Guest".
const NO_NAME_YET = "";

interface BundleSource {
  getBundle(request: GetBundleRequest): Promise<GetBundleResult>;
}

/** Everything the guest holds after the handshake, ready to send with `join` (slice 2, piece 2.4). */
interface GuestChat {
  chatId: string;
  expiresAt: number;
  token: string;
  session: DoubleRatchet;
  firstEnvelope: EnvelopeJson;
}

/** The guest's "Join chat": check the host's keys against the link, then open an encrypted session. */
class JoinChat {
  constructor(private readonly relay: BundleSource) {}

  async join(invite: Invite): Promise<GuestChat> {
    const { bundle, expiresAt } = await this.relay.getBundle({ chatId: invite.chatId });
    const hostBundle = PreKeyBundle.fromJSON(bundle);
    // Throws KeyMismatchError before any key agreement if the keys aren't the link's host.
    const handshake = X3dhInitiator.start(hostBundle, invite.fingerprint);
    const session = DoubleRatchet.initiator(handshake);

    const profile = Payload.encode({ t: "profile", name: NO_NAME_YET });
    const firstEnvelope = new Envelope(session.encrypt(profile), handshake.header).toJSON();
    const token = ParticipantToken.generate();
    return { chatId: invite.chatId, expiresAt, token, session, firstEnvelope };
  }
}

export { JoinChat, type GuestChat };

import {
  DoubleRatchet,
  Envelope,
  PreKeyBundle,
  X3dhInitiator,
  type GetBundleRequest,
  type GetBundleResult,
  type JoinRequest,
  type JoinResult,
} from "@whisper-room/protocol";
import { ParticipantToken } from "./participant-token";
import { Payload } from "./payload";
import type { Invite } from "./share-link";

// Names arrive in slice 6; an empty name shows as "Guest".
const NO_NAME_YET = "";

interface GuestRelay {
  getBundle(request: GetBundleRequest): Promise<GetBundleResult>;
  join(request: JoinRequest): Promise<JoinResult>;
}

/** Everything the guest holds once seated in the chat. */
interface GuestChat {
  chatId: string;
  expiresAt: number;
  token: string;
  session: DoubleRatchet;
  peerOnline: boolean;
}

/** The guest's "Join chat": check the host's keys, open an encrypted session, take the seat. */
class JoinChat {
  constructor(private readonly relay: GuestRelay) {}

  async join(invite: Invite): Promise<GuestChat> {
    const { bundle } = await this.relay.getBundle({ chatId: invite.chatId });
    const hostBundle = PreKeyBundle.fromJSON(bundle);
    // Throws KeyMismatchError before any key agreement if the keys aren't the link's host.
    const handshake = X3dhInitiator.start(hostBundle, invite.fingerprint);
    const session = DoubleRatchet.initiator(handshake);

    const profile = Payload.encode({ t: "profile", name: NO_NAME_YET });
    const envelope = new Envelope(session.encrypt(profile), handshake.header).toJSON();
    const token = ParticipantToken.generate();
    const seat = await this.relay.join({ chatId: invite.chatId, token, envelope });
    return {
      chatId: invite.chatId,
      expiresAt: seat.expiresAt,
      token,
      session,
      peerOnline: seat.peerOnline,
    };
  }
}

export { JoinChat, type GuestChat };

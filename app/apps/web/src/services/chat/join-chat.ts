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
import { ChatChannel } from "./chat-channel";
import type { ChatSessions } from "./chat-sessions";
import { ParticipantToken } from "./participant-token";
import { Payload } from "./payload";
import type { Invite } from "./share-link";

// Names arrive in slice 6; an empty name shows as "Guest".
const NO_NAME_YET = "";

interface GuestRelay {
  getBundle(request: GetBundleRequest): Promise<GetBundleResult>;
  join(request: JoinRequest): Promise<JoinResult>;
}

/** What the Join screen needs; the ratchet and token stay in the session store. */
interface GuestChat {
  chatId: string;
  expiresAt: number;
  peerOnline: boolean;
}

/** The guest's "Join chat": check the host's keys, open an encrypted session, take the seat. */
class JoinChat {
  constructor(
    private readonly relay: GuestRelay,
    private readonly sessions: ChatSessions,
    private readonly clock: { now(): number } = Date,
  ) {}

  async join(invite: Invite): Promise<GuestChat> {
    const { bundle } = await this.relay.getBundle({ chatId: invite.chatId });
    const hostBundle = PreKeyBundle.fromJSON(bundle);
    // Throws KeyMismatchError before any key agreement if the keys aren't the link's host.
    const handshake = X3dhInitiator.start(hostBundle, invite.fingerprint);
    const ratchet = DoubleRatchet.initiator(handshake);

    const profile = Payload.encode({ t: "profile", name: NO_NAME_YET });
    const envelope = new Envelope(ratchet.encrypt(profile), handshake.header).toJSON();
    const token = ParticipantToken.generate();
    const { chatId } = invite;
    const { expiresAt, peerOnline } = await this.relay.join({ chatId, token, envelope });
    const channel = ChatChannel.forGuest(ratchet);
    const session = { role: "guest" as const, chatId, token, expiresAt, channel };
    const startedAt = this.clock.now();
    this.sessions.save({ ...session, peer: null, messages: [], startedAt, peerOnline });
    return { chatId, expiresAt, peerOnline };
  }
}

export { JoinChat, type GuestChat };

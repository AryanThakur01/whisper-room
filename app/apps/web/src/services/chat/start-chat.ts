import { HostKeys, type CreateRequest, type CreateResult } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";
import { ChatChannel } from "./chat-channel";
import { ParticipantToken } from "./participant-token";
import { ShareLink } from "./share-link";
import { DisplayName } from "@/utils/display-name";

interface ChatCreator {
  createChat(request: CreateRequest): Promise<CreateResult>;
}

/** What the Home screen needs; the keys stay in the session store, never in page state. */
interface HostedChat extends CreateResult {
  link: string;
}

/** The host's "Start a chat": fresh keys, the public bundle to the relay, the link back. */
class StartChat {
  constructor(
    private readonly relay: ChatCreator,
    private readonly origin: string,
    private readonly sessions: ChatSessions,
    private readonly clock: { now(): number } = Date,
  ) {}

  async run(lifetimeHours: number, name = ""): Promise<HostedChat> {
    const hostKeys = HostKeys.generate();
    const token = ParticipantToken.generate();
    const bundle = hostKeys.toBundle().toJSON();
    const request = { lifetimeHours, bundle, token };
    const { chatId, expiresAt } = await this.relay.createChat(request);

    const channel = ChatChannel.forHost(hostKeys);
    const link = ShareLink.build(this.origin, chatId, hostKeys.fingerprint);
    const session = { role: "host" as const, chatId, token, expiresAt, channel, link };
    const myName = DisplayName.clean(name);
    this.sessions.save({
      ...session,
      peer: null,
      messages: [],
      startedAt: this.clock.now(),
      myName,
    });
    return { chatId, expiresAt, link };
  }
}

export { StartChat, type ChatCreator, type HostedChat };

import { HostKeys, type CreateRequest, type CreateResult } from "@whisper-room/protocol";
import { ParticipantToken } from "./participant-token";
import { ShareLink } from "./share-link";

// The lifetime picker arrives in slice 4; until then every chat lasts the default.
const DEFAULT_LIFETIME_HOURS = 24;

interface ChatCreator {
  createChat(request: CreateRequest): Promise<CreateResult>;
}

interface HostedChat extends CreateResult {
  link: string;
  token: string;
  hostKeys: HostKeys;
}

/** The host's "Start a chat": fresh keys, the public bundle to the relay, the link back. */
class StartChat {
  constructor(
    private readonly relay: ChatCreator,
    private readonly origin: string,
  ) {}

  async run(): Promise<HostedChat> {
    const hostKeys = HostKeys.generate();
    const token = ParticipantToken.generate();
    const bundle = hostKeys.toBundle().toJSON();
    const request = { lifetimeHours: DEFAULT_LIFETIME_HOURS, bundle, token };
    const created = await this.relay.createChat(request);
    const link = ShareLink.build(this.origin, created.chatId, hostKeys.fingerprint);
    return { ...created, link, token, hostKeys };
  }
}

export { StartChat, type ChatCreator, type HostedChat };

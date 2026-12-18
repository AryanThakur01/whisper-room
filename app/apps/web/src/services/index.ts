import { ChatSessions } from "@/services/chat/chat-sessions";
import { Inbox } from "@/services/chat/inbox";
import { JoinChat } from "@/services/chat/join-chat";
import { Outbox } from "@/services/chat/outbox";
import { StartChat } from "@/services/chat/start-chat";
import { RelayClient } from "@/services/relay/relay-client";
import { RelayConfigClient } from "@/services/relay/relay-config-client";
import { config } from "@/configs";

const relay = RelayClient.connect(config.relayUrl);
const sessions = new ChatSessions();

// One listener for the whole app, so no message arrives while nobody is listening.
new Inbox(relay, sessions).start();

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  sessions,
  relayConfig: new RelayConfigClient(config.relayUrl),
  startChat: new StartChat(relay, config.appUrl, sessions),
  joinChat: new JoinChat(relay, sessions),
  outbox: new Outbox(relay, sessions),
};

export { services };

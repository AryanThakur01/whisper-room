import { ChatSessions } from "@/services/chat/chat-sessions";
import { HostInbox } from "@/services/chat/host-inbox";
import { JoinChat } from "@/services/chat/join-chat";
import { StartChat } from "@/services/chat/start-chat";
import { RelayClient } from "@/services/relay/relay-client";
import { config } from "@/configs";

const relay = RelayClient.connect(config.relayUrl);
const sessions = new ChatSessions();

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  sessions,
  startChat: new StartChat(relay, config.appUrl, sessions),
  joinChat: new JoinChat(relay, sessions),
  hostInbox: new HostInbox(relay, sessions),
};

export { services };

import { HostInbox } from "@/services/chat/host-inbox";
import { JoinChat } from "@/services/chat/join-chat";
import { StartChat } from "@/services/chat/start-chat";
import { RelayClient } from "@/services/relay/relay-client";
import { config } from "@/configs";

const relay = RelayClient.connect(config.relayUrl);

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  startChat: new StartChat(relay, config.appUrl),
  joinChat: new JoinChat(relay),
  hostInbox: new HostInbox(relay),
};

export { services };

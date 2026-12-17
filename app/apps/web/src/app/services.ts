import { PendingJoin } from "@/chat/pending-join";
import { StartChat } from "@/chat/start-chat";
import { RelayClient } from "@/relay/relay-client";
import { config } from "./config";

const relay = RelayClient.connect(config.relayUrl);

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  startChat: new StartChat(relay, config.appUrl),
  joinChat: new PendingJoin(),
};

export { services };

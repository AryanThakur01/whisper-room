import { StartChat } from "@/chat/start-chat";
import { RelayClient } from "@/relay/relay-client";

const relay = RelayClient.connect();

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  startChat: new StartChat(relay, window.location.origin),
};

export { services };

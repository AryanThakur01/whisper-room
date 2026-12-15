import { StartChat } from "@/chat/start-chat";
import { FakeRelay } from "@/relay/fake-relay";

const relay = new FakeRelay();

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  startChat: new StartChat(relay, window.location.origin),
};

export { services };

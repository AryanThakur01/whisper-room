import { ChatSessions } from "@/services/chat/chat-sessions";
import { Expiries } from "@/services/chat/expiries";
import { Inbox } from "@/services/chat/inbox";
import { JoinChat } from "@/services/chat/join-chat";
import { Outbox } from "@/services/chat/outbox";
import { StartChat } from "@/services/chat/start-chat";
import { RelayClient } from "@/services/relay/relay-client";
import { RelayConfigClient } from "@/services/relay/relay-config-client";
import { ServerClock } from "@/services/relay/server-clock";
import { config } from "@/configs";

const relay = RelayClient.connect(config.relayUrl);
const sessions = new ChatSessions();

const clock = new ServerClock();

// App-wide listeners, so nothing arrives while no screen is listening.
relay.onHello(({ serverTime }) => clock.sync(serverTime));
new Inbox(relay, sessions).start();
new Expiries(relay, sessions).start();

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  sessions,
  clock,
  relayConfig: new RelayConfigClient(config.relayUrl),
  startChat: new StartChat(relay, config.appUrl, sessions),
  joinChat: new JoinChat(relay, sessions),
  outbox: new Outbox(relay, sessions),
};

export { services };

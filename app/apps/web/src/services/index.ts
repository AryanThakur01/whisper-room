import { ChatSessions } from "@/services/chat/chat-sessions";
import { Expiries } from "@/services/chat/expiries";
import { Inbox } from "@/services/chat/inbox";
import { JoinChat } from "@/services/chat/join-chat";
import { EndChat } from "@/services/chat/end-chat";
import { NewChatPrompt } from "@/services/chat/new-chat-prompt";
import { Outbox } from "@/services/chat/outbox";
import { ProfileReply } from "@/services/chat/profile-reply";
import { PeerDepartures } from "@/services/chat/peer-departures";
import { PresenceWatch } from "@/services/chat/presence-watch";
import { Resumer } from "@/services/chat/resumer";
import { StartChat } from "@/services/chat/start-chat";
import { NameMemory } from "@/services/profile/name-memory";
import { RelayClient } from "@/services/relay/relay-client";
import { ChatPersistence, type StoredChat } from "@/services/storage/chat-persistence";
import { ChatVault } from "@/services/storage/chat-vault";
import { RelayConfigClient } from "@/services/relay/relay-config-client";
import { ServerClock } from "@/services/relay/server-clock";
import { config } from "@/configs";

const relay = RelayClient.connect(config.relayUrl);
const sessions = new ChatSessions();

const clock = new ServerClock();

// App-wide listeners, so nothing arrives while no screen is listening.
relay.onHello(({ serverTime }) => clock.sync(serverTime));
const profileReply = new ProfileReply(relay, sessions);
const replyWithProfile = (chatId: string) => void profileReply.send(chatId);
new Inbox(relay, sessions, replyWithProfile, () => clock.now()).start();
new Expiries(relay, sessions).start();
new PresenceWatch(relay, sessions).start();
new PeerDepartures(relay, sessions).start();
const resumer = new Resumer(relay, sessions, clock, replyWithProfile);
resumer.start();

/** Loads this browser's saved chats, then saves every change; without IndexedDB, chats stay in memory. */
async function restoreChats(): Promise<void> {
  try {
    const persistence = new ChatPersistence(await ChatVault.open<StoredChat>());
    (await persistence.load()).forEach((session) => sessions.save(session));
    sessions.persistTo(persistence);
  } catch (error) {
    console.warn(
      "Chats can't be saved in this browser:",
      error instanceof Error ? error.message : error,
    );
  }
  void resumer.loaded();
}

// localStorage itself can throw (blocked site data), so it is reached only inside NameMemory's guards.
const nameStorage = {
  getItem: (key: string) => localStorage.getItem(key),
  setItem: (key: string, value: string) => localStorage.setItem(key, value),
  removeItem: (key: string) => localStorage.removeItem(key),
};

/** The app's long-lived objects, created once and handed to the pages that need them. */
const services = {
  sessions,
  restoreChats,
  clock,
  relayConfig: new RelayConfigClient(config.relayUrl),
  startChat: new StartChat(relay, config.appUrl, sessions, clock),
  joinChat: new JoinChat(relay, sessions, clock),
  outbox: new Outbox(relay, sessions, () => clock.now()),
  endChat: new EndChat(relay, sessions),
  nameMemory: new NameMemory(nameStorage),
  newChatPrompt: new NewChatPrompt(),
};

export { services };

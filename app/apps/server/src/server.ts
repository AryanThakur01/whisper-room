import { createServer } from "node:http";
import { createApp } from "./app";
import { ChatStore } from "./chats/chat-store";
import type { Database } from "./db/database";
import { CreateChatHandler } from "./relay/handlers/create-chat";
import { GetBundleHandler } from "./relay/handlers/get-bundle";
import { JoinHandler } from "./relay/handlers/join";
import { Courier } from "./relay/courier";
import { QueueStore } from "./queue/queue-store";
import { attachRelay } from "./relay/relay";

/** Builds the HTTP server and the relay on top of an open database. */
export function createRelayServer(database: Database) {
  const server = createServer(createApp(database));
  const chatStore = new ChatStore(database.db);
  const courier = new Courier(new QueueStore(database.db));
  const handlers = {
    createChat: new CreateChatHandler(chatStore),
    getBundle: new GetBundleHandler(chatStore),
    join: new JoinHandler(chatStore, courier),
  };
  const relay = attachRelay(server, handlers);
  return { server, relay };
}

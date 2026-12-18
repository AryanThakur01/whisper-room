import { createServer } from "node:http";
import { createApp } from "./app";
import { ChatStore } from "./chats/chat-store";
import type { Database } from "./db/database";
import { CreateChatHandler } from "./relay/handlers/create-chat";
import { GetBundleHandler } from "./relay/handlers/get-bundle";
import { JoinHandler } from "./relay/handlers/join";
import { SendHandler } from "./relay/handlers/send";
import { Courier } from "./relay/courier";
import { QueueStore } from "./queue/queue-store";
import { Seats } from "./relay/seats";
import { attachRelay } from "./relay/relay";

/** Builds the HTTP server and the relay on top of an open database. */
export function createRelayServer(database: Database) {
  const server = createServer(createApp(database));
  const chatStore = new ChatStore(database.db);
  const queue = new QueueStore(database.db);
  const courier = new Courier(queue);
  const seats = new Seats();
  const handlers = {
    createChat: new CreateChatHandler(chatStore, seats),
    getBundle: new GetBundleHandler(chatStore),
    join: new JoinHandler(chatStore, seats, courier),
    send: new SendHandler(queue, seats, courier),
  };
  const relay = attachRelay(server, seats, handlers);
  return { server, relay };
}

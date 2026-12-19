import { createServer } from "node:http";
import { createApp } from "./app";
import { ChatStore } from "./chats/chat-store";
import { Lifetimes } from "./chats/lifetimes";
import { config, type ServerConfig } from "./config";
import type { Database } from "./db/database";
import { ExpiryJob } from "./expiry/expiry-job";
import { CreateChatHandler } from "./relay/handlers/create-chat";
import { GetBundleHandler } from "./relay/handlers/get-bundle";
import { JoinHandler } from "./relay/handlers/join";
import { LeaveHandler } from "./relay/handlers/leave";
import { ResumeHandler } from "./relay/handlers/resume";
import { SendHandler } from "./relay/handlers/send";
import { Courier } from "./relay/courier";
import { QueueStore } from "./queue/queue-store";
import { PresenceNotices } from "./relay/presence";
import { Seats } from "./relay/seats";
import { attachRelay } from "./relay/relay";

/** Builds the HTTP server and the relay on top of an open database. */
export function createRelayServer(database: Database, settings: ServerConfig = config) {
  const lifetimes = new Lifetimes(settings.lifetime);
  const server = createServer(createApp(database, lifetimes, settings.clientOrigin));
  const chatStore = new ChatStore(database.db);
  const queue = new QueueStore(database.db);
  const courier = new Courier(queue);
  const seats = new Seats();
  const presence = new PresenceNotices(seats);
  const handlers = {
    createChat: new CreateChatHandler(chatStore, seats, lifetimes),
    getBundle: new GetBundleHandler(chatStore),
    join: new JoinHandler(chatStore, seats, courier, presence),
    send: new SendHandler(queue, seats, courier),
    resume: new ResumeHandler(chatStore, seats, courier, presence),
    leave: new LeaveHandler(chatStore, seats),
  };
  const relay = attachRelay(server, seats, presence, handlers, settings.clientOrigin);

  // Everyone still in an expired chat's room hears about it, then leaves the room.
  const announceExpired = (chatId: string) => {
    relay.to(chatId).emit("expired", { chatId });
    relay.in(chatId).socketsLeave(chatId);
  };
  const expiry = new ExpiryJob(chatStore, announceExpired);
  return { server, relay, expiry };
}

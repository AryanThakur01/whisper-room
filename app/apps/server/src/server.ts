import { createServer } from "node:http";
import { createApp } from "./app";
import { attachRelay } from "./relay/relay";

export function createRelayServer() {
  const server = createServer(createApp());
  const relay = attachRelay(server);
  return { server, relay };
}

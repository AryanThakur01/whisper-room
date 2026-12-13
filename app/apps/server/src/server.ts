import { createServer } from "node:http";
import { createApp } from "./app";
import { attachRelay } from "./relay";

export function createRelayServer() {
  const server = createServer(createApp());
  const wss = attachRelay(server);
  return { server, wss };
}

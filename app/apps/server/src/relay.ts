import type { Server } from "node:http";
import { WebSocketServer } from "ws";
import { PROTOCOL_VERSION } from "@whisper-room/protocol";

/** Attaches the relay at `/ws` and greets every new connection with `hello`. */
export function attachRelay(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket) => {
    socket.send(
      JSON.stringify({ type: "hello", protocolVersion: PROTOCOL_VERSION, serverTime: Date.now() }),
    );
  });

  return wss;
}

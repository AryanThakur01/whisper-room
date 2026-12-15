import type { Server as HttpServer } from "node:http";
import { Server, type ServerOptions } from "socket.io";
import { PROTOCOL_VERSION } from "@whisper-room/protocol";

/** API spec section 3: WebSocket only, 32 KB payloads, heartbeat every 25 seconds. */
const OPTIONS: Partial<ServerOptions> = {
  transports: ["websocket"],
  maxHttpBufferSize: 32 * 1024,
  pingInterval: 25_000,
  pingTimeout: 20_000,
};

/** Attaches the Socket.IO relay and greets every new connection with `hello`. */
export function attachRelay(server: HttpServer): Server {
  const io = new Server(server, OPTIONS);

  io.on("connection", (socket) => {
    const hello = { protocolVersion: PROTOCOL_VERSION, serverTime: Date.now() };
    socket.emit("hello", hello);
  });

  return io;
}

import type { Server as HttpServer } from "node:http";
import { Server, type ServerOptions, type Socket } from "socket.io";
import { PROTOCOL_VERSION } from "@whisper-room/protocol";
import { EventRoute } from "./event-route";
import { CreateChatHandler } from "./handlers/create-chat";
import { Payloads } from "./payloads";

/** API spec section 3: WebSocket only, 32 KB payloads, heartbeat every 25 seconds. */
const OPTIONS: Partial<ServerOptions> = {
  transports: ["websocket"],
  maxHttpBufferSize: 32 * 1024,
  pingInterval: 25_000,
  pingTimeout: 20_000,
};

const createChat = new CreateChatHandler();

/** Greets a new connection and wires its request events. */
function welcome(socket: Socket): void {
  const hello = { protocolVersion: PROTOCOL_VERSION, serverTime: Date.now() };
  socket.emit("hello", hello);
  EventRoute.register(socket, "create", Payloads.create, (payload) => createChat.handle(payload));
}

/** Attaches the Socket.IO relay to the HTTP server. */
export function attachRelay(server: HttpServer): Server {
  const io = new Server(server, OPTIONS);
  io.on("connection", welcome);
  return io;
}

import type { Server as HttpServer } from "node:http";
import { Server, type ServerOptions, type Socket } from "socket.io";
import { PROTOCOL_VERSION } from "@whisper-room/protocol";
import { EventRoute } from "./event-route";
import type { PresenceNotices } from "./presence";
import type { CreateChatHandler } from "./handlers/create-chat";
import type { GetBundleHandler } from "./handlers/get-bundle";
import type { JoinHandler } from "./handlers/join";
import type { LeaveHandler } from "./handlers/leave";
import type { ResumeHandler } from "./handlers/resume";
import type { SendHandler } from "./handlers/send";
import { Payloads } from "./payloads";
import type { Seats } from "./seats";

/** API spec section 3: WebSocket only, 32 KB payloads, heartbeat every 25 seconds. */
const OPTIONS: Partial<ServerOptions> = {
  transports: ["websocket"],
  maxHttpBufferSize: 32 * 1024,
  pingInterval: 25_000,
  pingTimeout: 20_000,
};

/** One handler per request event. */
export interface RelayHandlers {
  createChat: CreateChatHandler;
  getBundle: GetBundleHandler;
  join: JoinHandler;
  send: SendHandler;
  resume: ResumeHandler;
  leave: LeaveHandler;
}

/** Attaches the Socket.IO relay to the HTTP server and wires each connection's events. */
export function attachRelay(
  server: HttpServer,
  seats: Seats,
  presence: PresenceNotices,
  handlers: RelayHandlers,
): Server {
  const io = new Server(server, OPTIONS);

  io.on("connection", (socket: Socket) => {
    const hello = { protocolVersion: PROTOCOL_VERSION, serverTime: Date.now() };
    socket.emit("hello", hello);
    socket.on("disconnect", () => void presence.closed(socket.nsp, seats.release(socket.id)));
    EventRoute.register(socket, "create", Payloads.create, (payload) =>
      handlers.createChat.handle(payload, socket),
    );
    EventRoute.register(socket, "get_bundle", Payloads.getBundle, (payload) =>
      handlers.getBundle.handle(payload),
    );
    EventRoute.register(socket, "join", Payloads.join, (payload) =>
      handlers.join.handle(payload, socket),
    );
    EventRoute.register(socket, "send", Payloads.send, (payload) =>
      handlers.send.handle(payload, socket),
    );
    EventRoute.register(socket, "resume", Payloads.resume, (payload) =>
      handlers.resume.handle(payload, socket),
    );
    EventRoute.register(socket, "leave", Payloads.leave, (payload) =>
      handlers.leave.handle(payload, socket),
    );
  });

  return io;
}

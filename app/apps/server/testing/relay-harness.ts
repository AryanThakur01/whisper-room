import type { AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import type { ClientEvents, Hello, ServerEvents } from "@whisper-room/protocol";
import { eq } from "drizzle-orm";
import type { Database } from "../src/db/database";
import { queuedMessages } from "../src/db/schema";
import { config } from "../src/config";
import { createRelayServer } from "../src/server";

export type TestClient = Socket<ServerEvents, ClientEvents>;

// Sent like a browser on the app's own page would, since the relay checks it.
const CLIENT_OPTIONS = {
  transports: ["websocket"],
  reconnection: false,
  forceNew: true,
  extraHeaders: { origin: config.clientOrigin },
};

/** A relay on a free port, plus clients that connect to it. */
export class RelayHarness {
  private readonly clients: TestClient[] = [];

  private constructor(
    private readonly relay: ReturnType<typeof createRelayServer>,
    private readonly database: Database,
    readonly url: string,
  ) {}

  /** Starts a relay on the given database; the caller opens and closes the database. */
  static async start(database: Database): Promise<RelayHarness> {
    const relay = createRelayServer(database);
    await new Promise<void>((resolve) => relay.server.listen(0, resolve));
    const { port } = relay.server.address() as AddressInfo;
    return new RelayHarness(relay, database, `http://localhost:${port}`);
  }

  /** The ids of the connections in a chat's room. */
  async roomMembers(chatId: string): Promise<string[]> {
    const sockets = await this.relay.relay.in(chatId).fetchSockets();
    return sockets.map((socket) => socket.id);
  }

  /** How many messages wait in a chat's queue. */
  async queuedCount(chatId: string): Promise<number> {
    const rows = await this.database.db
      .select()
      .from(queuedMessages)
      .where(eq(queuedMessages.chatId, chatId));
    return rows.length;
  }

  /** Runs the expiry job once, instead of waiting for its minute. */
  async expireNow(): Promise<void> {
    await this.relay.expiry.runOnce();
  }

  /** Connects a client and waits for its `hello`. */
  async connect(): Promise<{ client: TestClient; hello: Hello }> {
    const client: TestClient = io(this.url, CLIENT_OPTIONS);
    this.clients.push(client);
    const hello = await new Promise<Hello>((resolve) => client.once("hello", resolve));
    return { client, hello };
  }

  /** Disconnects every client; closing the relay also closes the HTTP server. */
  async stop(): Promise<void> {
    this.clients.forEach((client) => client.disconnect());
    await this.relay.relay.close();
  }
}

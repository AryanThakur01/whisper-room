import { io, type Socket } from "socket.io-client";
import type {
  ClientEvents,
  CreateRequest,
  CreateResult,
  Delivery,
  GetBundleRequest,
  GetBundleResult,
  JoinRequest,
  JoinResult,
  Result,
  SendRequest,
  SendResult,
  ServerEvents,
} from "@whisper-room/protocol";
import type { ChatCreator } from "@/services/chat/start-chat";
import { RelayRequestError } from "./relay-request-error";

type RelaySocket = Socket<ServerEvents, ClientEvents>;

/** API spec section 3: WebSocket only, resend unanswered requests, reconnect 1 s doubling to 15 s. */
const OPTIONS = {
  transports: ["websocket"],
  ackTimeout: 10_000,
  retries: 3,
  reconnectionDelay: 1_000,
  reconnectionDelayMax: 15_000,
};

/** The app's one connection to the relay; turns refusals into RelayRequestError. */
class RelayClient implements ChatCreator {
  constructor(private readonly socket: RelaySocket) {}

  /** Connects to the relay at `url` (see configs/configs.ts). */
  static connect(url: string): RelayClient {
    const socket: RelaySocket = io(url, OPTIONS);
    return new RelayClient(socket);
  }

  async createChat(request: CreateRequest): Promise<CreateResult> {
    const result = await this.socket.emitWithAck("create", request);
    return RelayClient.unwrap(result);
  }

  async getBundle(request: GetBundleRequest): Promise<GetBundleResult> {
    const result = await this.socket.emitWithAck("get_bundle", request);
    return RelayClient.unwrap(result);
  }

  async join(request: JoinRequest): Promise<JoinResult> {
    const result = await this.socket.emitWithAck("join", request);
    return RelayClient.unwrap(result);
  }

  async send(request: SendRequest): Promise<SendResult> {
    const result = await this.socket.emitWithAck("send", request);
    return RelayClient.unwrap(result);
  }

  /** Hands each delivery to `listener`, then confirms it even if that failed (API spec section 5). */
  onDeliver(listener: (delivery: Delivery) => void): () => void {
    const handler = (delivery: Delivery, confirm: () => void) => {
      try {
        listener(delivery);
      } catch (error) {
        console.error(
          "A delivery couldn't be handled:",
          error instanceof Error ? error.message : error,
        );
      } finally {
        confirm();
      }
    };
    this.socket.on("deliver", handler);
    return () => {
      this.socket.off("deliver", handler);
    };
  }

  private static unwrap<T>(result: Result<T>): T {
    if (!result.ok) throw new RelayRequestError(result.error);
    return result;
  }
}

export { RelayClient, type RelaySocket };

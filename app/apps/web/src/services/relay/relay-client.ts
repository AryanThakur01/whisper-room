import { io, type Socket } from "socket.io-client";
import type {
  ClientEvents,
  CreateRequest,
  CreateResult,
  GetBundleRequest,
  GetBundleResult,
  Result,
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

  private static unwrap<T>(result: Result<T>): T {
    if (!result.ok) throw new RelayRequestError(result.error);
    return result;
  }
}

export { RelayClient, type RelaySocket };

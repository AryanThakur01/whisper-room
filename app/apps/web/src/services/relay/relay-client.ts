import { io, type Socket } from "socket.io-client";
import type {
  ClientEvents,
  CreateRequest,
  ChatExpired,
  CreateResult,
  Delivery,
  GetBundleRequest,
  GetBundleResult,
  Hello,
  JoinRequest,
  JoinResult,
  LeaveRequest,
  LeaveResult,
  PeerLeft,
  Presence,
  Result,
  SendRequest,
  SendResult,
  ResumeRequest,
  ResumeResult,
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

  async resume(request: ResumeRequest): Promise<ResumeResult> {
    const result = await this.socket.emitWithAck("resume", request);
    return RelayClient.unwrap(result);
  }

  async leave(request: LeaveRequest): Promise<LeaveResult> {
    const result = await this.socket.emitWithAck("leave", request);
    return RelayClient.unwrap(result);
  }

  /** Calls `listener` when the other person ends one of this browser's chats. */
  onPeerLeft(listener: (event: PeerLeft) => void): () => void {
    this.socket.on("peer_left", listener);
    return () => {
      this.socket.off("peer_left", listener);
    };
  }

  /** Calls `listener` with the relay's greeting each time a connection opens. */
  onHello(listener: (hello: Hello) => void): () => void {
    this.socket.on("hello", listener);
    return () => {
      this.socket.off("hello", listener);
    };
  }

  /** Calls `listener` when the other person in one of this browser's chats goes online or offline. */
  onPresence(listener: (event: Presence) => void): () => void {
    this.socket.on("presence", listener);
    return () => {
      this.socket.off("presence", listener);
    };
  }

  /** Calls `listener` each time this browser's connection to the relay drops. */
  onDisconnect(listener: () => void): () => void {
    this.socket.on("disconnect", listener);
    return () => {
      this.socket.off("disconnect", listener);
    };
  }

  /** Calls `listener` when one of this tab's chats reaches its end time. */
  onExpired(listener: (event: ChatExpired) => void): () => void {
    this.socket.on("expired", listener);
    return () => {
      this.socket.off("expired", listener);
    };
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

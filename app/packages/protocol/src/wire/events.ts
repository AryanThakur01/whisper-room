import type { CreateRequest, CreateResult } from "./create";
import type { GetBundleRequest, GetBundleResult } from "./get-bundle";
import type { JoinRequest, JoinResult } from "./join";
import type { LeaveRequest, LeaveResult } from "./leave";
import type { ChatExpired, Delivery, PeerJoined, PeerLeft, Presence } from "./pushes";
import type { Result } from "./result";
import type { ResumeRequest, ResumeResult } from "./resume";
import type { SendRequest, SendResult } from "./send";

export interface Hello {
  protocolVersion: number;
  serverTime: number;
}

/** Events a client emits; each request is answered through its callback. */
export interface ClientEvents {
  create: (request: CreateRequest, callback: (result: Result<CreateResult>) => void) => void;
  get_bundle: (
    request: GetBundleRequest,
    callback: (result: Result<GetBundleResult>) => void,
  ) => void;
  join: (request: JoinRequest, callback: (result: Result<JoinResult>) => void) => void;
  send: (request: SendRequest, callback: (result: Result<SendResult>) => void) => void;
  resume: (request: ResumeRequest, callback: (result: Result<ResumeResult>) => void) => void;
  leave: (request: LeaveRequest, callback: (result: Result<LeaveResult>) => void) => void;
}

/** Events the relay pushes to a client. */
export interface ServerEvents {
  hello: (hello: Hello) => void;
  peer_joined: (event: PeerJoined) => void;
  presence: (event: Presence) => void;
  peer_left: (event: PeerLeft) => void;
  expired: (event: ChatExpired) => void;
  // The client calls `confirm` after handling it, even if decryption failed (API spec section 5).
  deliver: (delivery: Delivery, confirm: () => void) => void;
}

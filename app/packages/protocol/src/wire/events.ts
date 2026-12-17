import type { CreateRequest, CreateResult } from "./create";
import type { GetBundleRequest, GetBundleResult } from "./get-bundle";
import type { JoinRequest, JoinResult } from "./join";
import type { Result } from "./result";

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
}

/** Events the relay pushes to a client. */
export interface ServerEvents {
  hello: (hello: Hello) => void;
}

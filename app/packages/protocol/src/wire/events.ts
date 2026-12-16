import type { CreateRequest, CreateResult } from "./create";
import type { Result } from "./result";

export interface Hello {
  protocolVersion: number;
  serverTime: number;
}

/** Events a client emits; each request is answered through its callback. */
export interface ClientEvents {
  create: (request: CreateRequest, callback: (result: Result<CreateResult>) => void) => void;
}

/** Events the relay pushes to a client. */
export interface ServerEvents {
  hello: (hello: Hello) => void;
}

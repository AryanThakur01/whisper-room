import type { Socket } from "socket.io";
import type { Result } from "@whisper-room/protocol";
import type { z } from "zod";
import type { ConnectionLimits } from "./rate-limits";
import { RelayError } from "./relay-error";
import { Reply } from "./reply";

type Handler<P, R> = (payload: P, socket: Socket) => Promise<R>;

const BAD_PAYLOAD = new RelayError("BAD_REQUEST", "The request is not valid");
const TOO_MANY = new RelayError("RATE_LIMITED", "Too many requests; try again shortly");

/** Wires one request event: validate the payload, run the handler, answer through the callback. */
export class EventRoute {
  static register<S extends z.ZodType, R extends object>(
    socket: Socket,
    event: string,
    schema: S,
    handler: Handler<z.infer<S>, R>,
    limits: ConnectionLimits,
  ): void {
    socket.on(event, async (payload: unknown, callback: unknown) => {
      if (typeof callback !== "function") return;
      // Checked first, so malformed requests use up the allowance too.
      if (!limits.allow(event)) return callback(Reply.failure(TOO_MANY));
      callback(await EventRoute.answer(schema, payload, socket, handler));
    });
  }

  private static async answer<S extends z.ZodType, R extends object>(
    schema: S,
    payload: unknown,
    socket: Socket,
    handler: Handler<z.infer<S>, R>,
  ): Promise<Result<R>> {
    const parsed = schema.safeParse(payload);
    if (!parsed.success) return Reply.failure(BAD_PAYLOAD);
    try {
      return Reply.ok(await handler(parsed.data, socket));
    } catch (error) {
      return Reply.failure(error);
    }
  }
}

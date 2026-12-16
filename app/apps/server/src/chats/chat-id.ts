import { randomBytes } from "node:crypto";

const ID_BYTES = 16;

/** A chat id: 128 random bits as 22 base64url characters (technical design section 4). */
export class ChatId {
  static generate(): string {
    return randomBytes(ID_BYTES).toString("base64url");
  }
}

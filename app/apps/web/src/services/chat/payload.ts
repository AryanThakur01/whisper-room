import { Bytes } from "@whisper-room/protocol";

// PRD R9: a message body holds at most 4,000 characters.
const MAX_BODY_LENGTH = 4000;

/** First message from each side: who they are (technical design section 7). */
interface ProfilePayload {
  t: "profile";
  name: string;
}

/** One chat message: a client-made id, the text and the sender's clock (technical design section 7). */
interface TextPayload {
  t: "text";
  id: string;
  body: string;
  ts: number;
}

type ChatPayload = ProfilePayload | TextPayload;

/** The JSON inside every ciphertext, to and from bytes. */
class Payload {
  static encode(payload: ChatPayload): Uint8Array {
    return Bytes.fromUtf8(JSON.stringify(payload));
  }

  /** Throws on anything that isn't a known payload; the sender is never trusted blindly. */
  static decode(bytes: Uint8Array): ChatPayload {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (Payload.isProfile(value)) return { t: "profile", name: value.name };
    if (Payload.isText(value)) return { t: "text", id: value.id, body: value.body, ts: value.ts };
    throw new Error("Unknown payload");
  }

  private static isProfile(value: unknown): value is ProfilePayload {
    const candidate = value as Partial<ProfilePayload> | null;
    return candidate?.t === "profile" && typeof candidate.name === "string";
  }

  private static isText(value: unknown): value is TextPayload {
    const candidate = value as Partial<TextPayload> | null;
    if (candidate?.t !== "text" || typeof candidate.id !== "string") return false;
    const body = candidate.body;
    const validBody = typeof body === "string" && body.length <= MAX_BODY_LENGTH;
    return validBody && Number.isFinite(candidate.ts);
  }
}

export { Payload, type ChatPayload, type ProfilePayload, type TextPayload };

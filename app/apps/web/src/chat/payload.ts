import { Bytes } from "@whisper-room/protocol";

/** First message from each side: who they are (technical design section 7). */
interface ProfilePayload {
  t: "profile";
  name: string;
}

// Chat text joins this union in slice 3.
type ChatPayload = ProfilePayload;

/** The JSON inside every ciphertext, to and from bytes. */
class Payload {
  static encode(payload: ChatPayload): Uint8Array {
    return Bytes.fromUtf8(JSON.stringify(payload));
  }

  /** Throws on anything that isn't a known payload; the sender is never trusted blindly. */
  static decode(bytes: Uint8Array): ChatPayload {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (Payload.isProfile(value)) return { t: "profile", name: value.name };
    throw new Error("Unknown payload");
  }

  private static isProfile(value: unknown): value is ProfilePayload {
    const candidate = value as Partial<ProfilePayload> | null;
    return candidate?.t === "profile" && typeof candidate.name === "string";
  }
}

export { Payload, type ChatPayload, type ProfilePayload };

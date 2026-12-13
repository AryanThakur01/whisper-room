import { Bytes } from "../crypto";

/** Message keys kept for messages that have not arrived yet, each usable once. */
export class SkippedKeys {
  static readonly MAX_KEYS = 1000;

  constructor(private readonly keys = new Map<string, Uint8Array>()) {}

  get size(): number {
    return this.keys.size;
  }

  /** Stores a key, dropping the oldest one when the store is full. */
  add(ratchetKey: Uint8Array, messageNumber: number, messageKey: Uint8Array): void {
    this.keys.set(SkippedKeys.id(ratchetKey, messageNumber), messageKey);
    if (this.keys.size <= SkippedKeys.MAX_KEYS) return;

    const oldest = this.keys.keys().next().value!;
    this.keys.delete(oldest);
  }

  /** Returns the key and deletes it, so the same message can never be decrypted twice. */
  take(ratchetKey: Uint8Array, messageNumber: number): Uint8Array | null {
    const id = SkippedKeys.id(ratchetKey, messageNumber);
    const messageKey = this.keys.get(id) ?? null;
    this.keys.delete(id);

    return messageKey;
  }

  clone(): SkippedKeys {
    return new SkippedKeys(new Map(this.keys));
  }

  private static id(ratchetKey: Uint8Array, messageNumber: number): string {
    return `${Bytes.toHex(ratchetKey)}:${messageNumber}`;
  }
}

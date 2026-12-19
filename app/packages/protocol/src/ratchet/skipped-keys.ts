import { Bytes } from "../crypto";

const MESSAGE_KEY_LENGTH = 32;

/** Skipped keys as plain data, oldest first, for saving on this device only. */
export type SkippedKeysSecrets = { id: string; key: string }[];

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

  /** Keeps insertion order, so the oldest key is still the first to be dropped after a restore. */
  export(): SkippedKeysSecrets {
    return [...this.keys].map(([id, key]) => ({ id, key: Bytes.toBase64Url(key) }));
  }

  static restore(secrets: SkippedKeysSecrets): SkippedKeys {
    const decode = (key: string) =>
      Bytes.fromBase64UrlOfLength(key, MESSAGE_KEY_LENGTH, "Skipped message key");
    return new SkippedKeys(new Map(secrets.map(({ id, key }) => [id, decode(key)])));
  }

  private static id(ratchetKey: Uint8Array, messageNumber: number): string {
    return `${Bytes.toHex(ratchetKey)}:${messageNumber}`;
  }
}

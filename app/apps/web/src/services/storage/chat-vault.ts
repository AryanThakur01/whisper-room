import { openDB, type DBSchema, type IDBPDatabase } from "idb";

const DATABASE_NAME = "whisper-room";
const DATABASE_VERSION = 1;
const VAULT_KEY_ID = "vault";
// AES-GCM with a fresh 96 bit nonce for every save.
const KEY_ALGORITHM = { name: "AES-GCM", length: 256 } as const;
const NONCE_BYTES = 12;

interface SealedRecord {
  chatId: string;
  nonce: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
}

interface VaultSchema extends DBSchema {
  keys: { key: string; value: CryptoKey };
  chats: { key: string; value: SealedRecord };
}

type VaultDatabase = IDBPDatabase<VaultSchema>;

/** This browser's chats, one encrypted record each, in IndexedDB; the key never leaves the browser. */
class ChatVault<T extends { chatId: string }> {
  private constructor(
    private readonly db: VaultDatabase,
    private readonly key: CryptoKey,
  ) {}

  static async open<T extends { chatId: string }>(name = DATABASE_NAME): Promise<ChatVault<T>> {
    const db = await openDB<VaultSchema>(name, DATABASE_VERSION, {
      upgrade(database) {
        database.createObjectStore("keys");
        database.createObjectStore("chats", { keyPath: "chatId" });
      },
    });
    return new ChatVault<T>(db, await ChatVault.vaultKey(db));
  }

  async put(record: T): Promise<void> {
    const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
    const plaintext = new TextEncoder().encode(JSON.stringify(record));
    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      this.key,
      plaintext,
    );
    await this.db.put("chats", { chatId: record.chatId, nonce, ciphertext });
  }

  async get(chatId: string): Promise<T | undefined> {
    const sealed = await this.db.get("chats", chatId);
    return sealed && (await this.open(sealed));
  }

  async list(): Promise<T[]> {
    const sealed = await this.db.getAll("chats");
    return Promise.all(sealed.map((record) => this.open(record)));
  }

  async delete(chatId: string): Promise<void> {
    await this.db.delete("chats", chatId);
  }

  private async open({ nonce, ciphertext }: SealedRecord): Promise<T> {
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce },
      this.key,
      ciphertext,
    );
    return JSON.parse(new TextDecoder().decode(plaintext)) as T;
  }

  /** The browser makes the key once and marks it non-extractable: it can be used, never read out. */
  private static async vaultKey(db: VaultDatabase): Promise<CryptoKey> {
    const existing = await db.get("keys", VAULT_KEY_ID);
    if (existing) return existing;
    const usages: KeyUsage[] = ["encrypt", "decrypt"];
    const key = await crypto.subtle.generateKey(KEY_ALGORITHM, false, usages);
    await db.put("keys", key, VAULT_KEY_ID);
    return key;
  }
}

export { ChatVault };

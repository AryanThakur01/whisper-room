import { DisplayName } from "@/utils/display-name";

const KEY = "whisper-room-name";

type NameStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** "Remember my name on this device": the only name kept outside a chat, and only if asked. */
class NameMemory {
  constructor(private readonly storage: NameStorage) {}

  /** The remembered name, or null when there is none (or storage is blocked). */
  load(): string | null {
    try {
      return DisplayName.clean(this.storage.getItem(KEY) ?? "") || null;
    } catch {
      return null;
    }
  }

  remember(name: string): void {
    try {
      this.storage.setItem(KEY, DisplayName.clean(name));
    } catch {
      // Storage blocked: the name is simply not remembered.
    }
  }

  forget(): void {
    try {
      this.storage.removeItem(KEY);
    } catch {
      // Nothing was stored.
    }
  }
}

export { NameMemory, type NameStorage };

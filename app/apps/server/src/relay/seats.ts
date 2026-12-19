import type { Role } from "../db/schema";

/** Which seat each live connection holds in which chat; only a seat holder may send (API spec 3). */
export class Seats {
  private readonly byConnection = new Map<string, Map<string, Role>>();

  take(connectionId: string, chatId: string, role: Role): void {
    const held = this.byConnection.get(connectionId) ?? new Map<string, Role>();
    held.set(chatId, role);
    this.byConnection.set(connectionId, held);
  }

  roleOf(connectionId: string, chatId: string): Role | undefined {
    return this.byConnection.get(connectionId)?.get(chatId);
  }

  /** Called when a connection closes; returns the seats it held, by chat. */
  release(connectionId: string): ReadonlyMap<string, Role> {
    const held = this.byConnection.get(connectionId) ?? new Map<string, Role>();
    this.byConnection.delete(connectionId);
    return held;
  }
}

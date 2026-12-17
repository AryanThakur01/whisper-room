import type { Invite } from "./share-link";

/** Stand-in until the real join lands (slice 2, pieces 2.2 to 2.4): stays "joining" for ever. */
class PendingJoin {
  join(_invite: Invite): Promise<void> {
    return new Promise(() => {});
  }
}

export { PendingJoin };

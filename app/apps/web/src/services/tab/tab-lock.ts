const LOCK_NAME = "whisper-room-active-tab";

/** The one Web Locks call used here; `navigator.locks` fits it. */
interface Locks {
  request(
    name: string,
    options: { ifAvailable: true },
    callback: (lock: object | null) => Promise<void>,
  ): Promise<unknown>;
}

/** Only one tab may drive this browser's chats: two tabs on one ratchet would corrupt it. */
class TabLock {
  /** True when this tab got the lock; it is then held until the tab closes. */
  static claim(locks: Locks | undefined = globalThis.navigator?.locks): Promise<boolean> {
    if (!locks) return Promise.resolve(true);
    return new Promise((resolve) => {
      void locks.request(LOCK_NAME, { ifAvailable: true }, (lock) => {
        resolve(lock !== null);
        // Never settles while this tab is open, so the lock is never handed back early.
        return lock ? new Promise<void>(() => {}) : Promise.resolve();
      });
    });
  }
}

export { TabLock };

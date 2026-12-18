/** The relay's time, worked out from `hello`, so a wrong device clock can't shift countdowns (10.4). */
class ServerClock {
  private offsetMs = 0;

  constructor(private readonly deviceNow: () => number = Date.now) {}

  /** Called with the relay's time as each connection opens. */
  sync(serverTime: number): void {
    this.offsetMs = serverTime - this.deviceNow();
  }

  now(): number {
    return this.deviceNow() + this.offsetMs;
  }
}

export { ServerClock };

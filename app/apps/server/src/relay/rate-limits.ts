type Clock = () => number;

/** How many in a row (`burst`), and how fast the allowance comes back. */
export interface Rate {
  burst: number;
  perSecond: number;
}

/** A token bucket: each request takes a token; tokens refill steadily up to the burst size. */
export class TokenBucket {
  private tokens: number;
  private refilledAt: number;

  constructor(
    private readonly rate: Rate,
    private readonly now: Clock = Date.now,
  ) {
    this.tokens = rate.burst;
    this.refilledAt = now();
  }

  take(): boolean {
    const now = this.now();
    const earned = ((now - this.refilledAt) / 1000) * this.rate.perSecond;
    this.tokens = Math.min(this.rate.burst, this.tokens + earned);
    this.refilledAt = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}

const PER_MINUTE = (count: number): Rate => ({ burst: count, perSecond: count / 60 });

// API spec section 7; `leave` shares the seat events' allowance.
const LIMITS: Record<string, Rate> = {
  create: PER_MINUTE(5),
  seat: PER_MINUTE(20),
  send: { burst: 20, perSecond: 10 },
};
const GROUP: Record<string, string> = {
  create: "create",
  get_bundle: "seat",
  join: "seat",
  resume: "seat",
  leave: "seat",
  send: "send",
};

/** One connection's allowances; reconnecting starts fresh, but `create` stays the scarce one. */
export class ConnectionLimits {
  // Every event together, known or not: well above honest use, so only a flood reaches it.
  static readonly ANY_BURST = 60;
  private static readonly ANY: Rate = { burst: ConnectionLimits.ANY_BURST, perSecond: 30 };

  private readonly buckets = new Map<string, TokenBucket>();
  private readonly any: TokenBucket;

  constructor(private readonly now: Clock = Date.now) {
    this.any = new TokenBucket(ConnectionLimits.ANY, now);
  }

  /** Whether this request event may run now; events without a limit always may. */
  allow(event: string): boolean {
    const group = GROUP[event];
    if (!group) return true;
    let bucket = this.buckets.get(group);
    if (!bucket) {
      bucket = new TokenBucket(LIMITS[group]!, this.now);
      this.buckets.set(group, bucket);
    }
    return bucket.take();
  }

  /** Counts every incoming event; false means the connection is flooding. */
  allowAny(): boolean {
    return this.any.take();
  }
}

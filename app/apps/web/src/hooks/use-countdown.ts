import { useEffect, useState } from "react";

const TICK_MS = 1000;

interface Clock {
  now(): number;
}

/** Milliseconds until `endsAt` by the relay's clock, updated every second. */
function useCountdown(endsAt: number, clock: Clock): number {
  const [now, setNow] = useState(() => clock.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [clock]);

  return endsAt - now;
}

export { useCountdown, type Clock };

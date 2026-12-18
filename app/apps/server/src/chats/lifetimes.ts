import type { RelayConfig } from "@whisper-room/protocol";
import type { LifetimeSettings } from "../config";

/** Which chat lifetimes the server allows; configuration, not code (PRD R37). */
export class Lifetimes {
  constructor(private readonly settings: LifetimeSettings) {}

  isAllowed(hours: number): boolean {
    return this.settings.optionsHours.includes(hours) && hours <= this.settings.maxHours;
  }

  toRelayConfig(): RelayConfig {
    const { optionsHours, defaultHours, maxHours } = this.settings;
    return {
      lifetimeOptionsHours: optionsHours,
      defaultLifetimeHours: defaultHours,
      maxLifetimeHours: maxHours,
    };
  }
}

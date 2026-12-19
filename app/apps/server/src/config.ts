type Env = Record<string, string | undefined>;

// Local defaults: the Docker database and the web app's dev server (technical design section 9.6).
const DEFAULTS = {
  port: 8080,
  databaseUrl: "postgres://whisper:whisper@localhost:5432/whisper_room",
  clientOrigin: "http://localhost:5173",
  lifetimeOptionsHours: [1, 6, 12, 24],
  lifetimeDefaultHours: 24,
  lifetimeMaxHours: 24,
};

export interface LifetimeSettings {
  optionsHours: number[];
  defaultHours: number;
  maxHours: number;
}

export interface ServerConfig {
  port: number;
  /** Network interface to listen on; every interface when unset. Production: 127.0.0.1, behind Caddy. */
  host: string | undefined;
  databaseUrl: string;
  clientOrigin: string;
  lifetime: LifetimeSettings;
}

/** Reads server settings from environment variables; refuses settings that contradict each other. */
export class ConfigReader {
  static read(env: Env): ServerConfig {
    const lifetime = {
      optionsHours: ConfigReader.wholeNumbers(
        env,
        "CHAT_LIFETIME_OPTIONS_HOURS",
        DEFAULTS.lifetimeOptionsHours,
      ),
      defaultHours: ConfigReader.wholeNumber(
        env,
        "CHAT_LIFETIME_DEFAULT_HOURS",
        DEFAULTS.lifetimeDefaultHours,
      ),
      maxHours: ConfigReader.wholeNumber(env, "CHAT_LIFETIME_MAX_HOURS", DEFAULTS.lifetimeMaxHours),
    };
    ConfigReader.checkLifetime(lifetime);
    return {
      port: ConfigReader.wholeNumber(env, "PORT", DEFAULTS.port),
      host: env.HOST || undefined,
      databaseUrl: env.DATABASE_URL || DEFAULTS.databaseUrl,
      clientOrigin: env.CLIENT_ORIGIN || DEFAULTS.clientOrigin,
      lifetime,
    };
  }

  private static checkLifetime({ optionsHours, defaultHours, maxHours }: LifetimeSettings): void {
    if (!optionsHours.includes(defaultHours)) {
      throw new Error("CHAT_LIFETIME_DEFAULT_HOURS must be one of CHAT_LIFETIME_OPTIONS_HOURS");
    }
    if (optionsHours.some((hours) => hours > maxHours)) {
      throw new Error("CHAT_LIFETIME_MAX_HOURS must be at least every lifetime option");
    }
  }

  private static wholeNumber(env: Env, name: string, fallback: number): number {
    const raw = env[name];
    if (raw === undefined || raw === "") return fallback;
    return ConfigReader.positive(raw, name);
  }

  private static wholeNumbers(env: Env, name: string, fallback: number[]): number[] {
    const raw = env[name];
    if (raw === undefined || raw === "") return fallback;
    return raw.split(",").map((part) => ConfigReader.positive(part.trim(), name));
  }

  private static positive(raw: string, name: string): number {
    const value = Number(raw);
    if (!Number.isInteger(value) || value <= 0)
      throw new Error(`${name} must be whole numbers above 0`);
    return value;
  }
}

/** This process's settings, read once at start-up. */
export const config = ConfigReader.read(process.env);

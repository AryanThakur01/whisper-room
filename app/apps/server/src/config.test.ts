import { describe, expect, it } from "vitest";
import { ConfigReader } from "./config";

describe("ConfigReader", () => {
  it("uses local defaults when nothing is set", () => {
    expect(ConfigReader.read({})).toEqual({
      port: 8080,
      host: undefined,
      databaseUrl: "postgres://whisper:whisper@localhost:5432/whisper_room",
      clientOrigin: "http://localhost:5173",
      lifetime: { optionsHours: [1, 6, 12, 24], defaultHours: 24, maxHours: 24 },
    });
  });

  it("reads every variable", () => {
    const env = {
      PORT: "9000",
      HOST: "127.0.0.1",
      DATABASE_URL: "postgres://db",
      CLIENT_ORIGIN: "https://whisperroom.app",
      CHAT_LIFETIME_OPTIONS_HOURS: "2, 4",
      CHAT_LIFETIME_DEFAULT_HOURS: "2",
      CHAT_LIFETIME_MAX_HOURS: "4",
    };
    expect(ConfigReader.read(env)).toEqual({
      port: 9000,
      host: "127.0.0.1",
      databaseUrl: "postgres://db",
      clientOrigin: "https://whisperroom.app",
      lifetime: { optionsHours: [2, 4], defaultHours: 2, maxHours: 4 },
    });
  });

  it.each([
    ["a port that isn't a number", { PORT: "abc" }, "PORT"],
    [
      "a lifetime option that isn't a whole number",
      { CHAT_LIFETIME_OPTIONS_HOURS: "1,1.5" },
      "CHAT_LIFETIME_OPTIONS_HOURS",
    ],
    [
      "a default that isn't one of the options",
      { CHAT_LIFETIME_DEFAULT_HOURS: "3" },
      "CHAT_LIFETIME_DEFAULT_HOURS",
    ],
    ["an option above the maximum", { CHAT_LIFETIME_MAX_HOURS: "12" }, "CHAT_LIFETIME_MAX_HOURS"],
  ])("refuses %s", (_, env, variable) => {
    expect(() => ConfigReader.read(env)).toThrow(variable);
  });
});

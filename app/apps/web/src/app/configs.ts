/** Every address that differs between environments; the ENV variable picks one by name. */
const configs = {
  development: {
    appUrl: "http://localhost:5173",
    relayUrl: "http://localhost:8080",
  },
  staging: {
    appUrl: "https://staging.whisperroom.app",
    relayUrl: "https://relay.staging.whisperroom.app",
  },
  production: {
    appUrl: "https://whisperroom.app",
    relayUrl: "https://relay.whisperroom.app",
  },
};

type ConfigName = keyof typeof configs;

export { configs, type ConfigName };

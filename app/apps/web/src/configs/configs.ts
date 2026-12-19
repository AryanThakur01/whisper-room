/** Every address that differs between environments; the ENV variable picks one by name. */
const configs = {
  development: {
    appUrl: "http://localhost:5173",
    relayUrl: "http://localhost:8080",
  },
  staging: {
    appUrl: "https://staging.whisper.aryanthakur.dev",
    relayUrl: "https://relay.staging.whisper.aryanthakur.dev",
  },
  production: {
    appUrl: "https://whisper.aryanthakur.dev",
    relayUrl: "https://relay.whisper.aryanthakur.dev",
  },
};

type ConfigName = keyof typeof configs;

export { configs, type ConfigName };

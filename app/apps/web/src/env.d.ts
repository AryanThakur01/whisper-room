/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The one environment variable: which entry of app/configs.ts this build uses. */
  readonly ENV: import("./app/configs").ConfigName;
}

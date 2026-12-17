/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The one environment variable: which entry of configs/configs.ts this build uses. */
  readonly ENV: import("./configs/configs").ConfigName;
}

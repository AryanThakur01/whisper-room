import sodium from "libsodium-wrappers-sumo";
import { CryptoError } from "./errors";

/** Loads libsodium once; every crypto class reads it through `Sodium.lib`. */
export class Sodium {
  private static loaded: typeof sodium | null = null;

  static async init(): Promise<void> {
    await sodium.ready;
    Sodium.loaded = sodium;
  }

  static get lib(): typeof sodium {
    if (!Sodium.loaded) throw new CryptoError("Call Sodium.init() before using crypto");
    return Sodium.loaded;
  }
}

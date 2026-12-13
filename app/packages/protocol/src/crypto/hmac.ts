import { Sodium } from "./sodium";

/** HMAC-SHA256 with a key of any length (the building block of HKDF). */
export class Hmac {
  static readonly LENGTH = 32;

  static sha256(key: Uint8Array, message: Uint8Array): Uint8Array {
    const lib = Sodium.lib;
    const state = lib.crypto_auth_hmacsha256_init(key);

    lib.crypto_auth_hmacsha256_update(state, message);
    return lib.crypto_auth_hmacsha256_final(state);
  }
}

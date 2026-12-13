import { CryptoError } from "../crypto";

/** The host's keys don't match the invite link, or a prekey signature is invalid. */
export class KeyMismatchError extends CryptoError {
  override name = "KeyMismatchError";
}

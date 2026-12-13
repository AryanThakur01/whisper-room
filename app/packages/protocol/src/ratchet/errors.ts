import { CryptoError } from "../crypto";

/** A message the ratchet cannot accept in its current state (sent too early, out of order). */
export class RatchetError extends CryptoError {
  override name = "RatchetError";
}

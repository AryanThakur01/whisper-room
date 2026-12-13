import { CryptoError } from "../crypto";

/** The guest's X3DH header names a prekey the host does not have (unknown or already used). */
export class X3dhError extends CryptoError {
  override name = "X3dhError";
}

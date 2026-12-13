import { Bytes } from "./bytes";
import { CryptoError } from "./errors";
import { Hmac } from "./hmac";

/** Inputs to one HKDF derivation. */
export interface HkdfParams {
  ikm: Uint8Array;
  salt: Uint8Array;
  info: Uint8Array;
  length: number;
}

/** HKDF-SHA256 key derivation, as specified in RFC 5869. */
export class Hkdf {
  static readonly MAX_LENGTH = 255 * Hmac.LENGTH;

  static derive({ ikm, salt, info, length }: HkdfParams): Uint8Array {
    const prk = Hkdf.extract(salt, ikm);
    return Hkdf.expand(prk, info, length);
  }

  /** Concentrates the input key material into one pseudorandom key. */
  static extract(salt: Uint8Array, ikm: Uint8Array): Uint8Array {
    const key = salt.length > 0 ? salt : new Uint8Array(Hmac.LENGTH);
    return Hmac.sha256(key, ikm);
  }

  /** Stretches the pseudorandom key into `length` bytes bound to `info`. */
  static expand(prk: Uint8Array, info: Uint8Array, length: number): Uint8Array {
    if (length > Hkdf.MAX_LENGTH) {
      throw new CryptoError(`HKDF output is limited to ${Hkdf.MAX_LENGTH} bytes`);
    }

    const blocks: Uint8Array[] = [];
    let previous: Uint8Array = new Uint8Array(0);

    for (let counter = 1; blocks.length * Hmac.LENGTH < length; counter++) {
      const input = Bytes.concat(previous, info, Uint8Array.of(counter));
      previous = Hmac.sha256(prk, input);
      blocks.push(previous);
    }
    return Bytes.concat(...blocks).slice(0, length);
  }
}

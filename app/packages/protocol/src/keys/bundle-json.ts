/** A prekey bundle as it travels over the wire: keys in base64url. */
export interface BundleJson {
  identityKey: string;
  signedPreKey: { id: number; publicKey: string; signature: string };
  oneTimePreKey?: { id: number; publicKey: string };
}

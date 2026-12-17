import type { BundleJson } from "../keys";

/** Payload of the `get_bundle` event: which chat the guest's link points at (API spec section 4). */
export interface GetBundleRequest {
  chatId: string;
}

/** The host's public keys and when the chat ends, for the guest's handshake. */
export interface GetBundleResult {
  bundle: BundleJson;
  expiresAt: number;
}

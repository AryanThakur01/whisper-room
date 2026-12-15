import type { BundleJson } from "../keys";

/** Payload of the `create` event (API spec section 4). */
export interface CreateRequest {
  lifetimeHours: number;
  bundle: BundleJson;
  token: string;
}

/** What the relay answers `create` with when it succeeds. */
export interface CreateResult {
  chatId: string;
  expiresAt: number;
}

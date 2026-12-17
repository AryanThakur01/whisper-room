import { CryptoError } from "@whisper-room/protocol";
import { RelayRequestError } from "@/services/relay/relay-request-error";

type JoinFailureReason = "expired" | "full" | "insecure" | "unavailable";

/** Sorts anything that stops a join into the screen the guest should see. */
class JoinFailure {
  static of(error: unknown): JoinFailureReason {
    // A key mismatch is a CryptoError too: the bundle can't be trusted either way.
    if (error instanceof CryptoError) return "insecure";
    if (!(error instanceof RelayRequestError)) return "unavailable";
    if (error.code === "CHAT_NOT_FOUND") return "expired";
    if (error.code === "CHAT_FULL") return "full";
    return "unavailable";
  }
}

export { JoinFailure, type JoinFailureReason };

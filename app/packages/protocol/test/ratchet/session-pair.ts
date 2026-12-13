import { DoubleRatchet, HostKeys, X3dhInitiator, X3dhResponder } from "../../src";

/** Runs a real X3DH handshake and returns both sides' ratchets, as at the start of a chat. */
export const createSessionPair = () => {
  const host = HostKeys.generate();
  const guestHandshake = X3dhInitiator.start(host.toBundle(), host.fingerprint);
  const hostHandshake = X3dhResponder.accept(host, guestHandshake.header);

  const guest = DoubleRatchet.initiator(guestHandshake);
  const hostRatchet = DoubleRatchet.responder(hostHandshake);

  const hostSignedPreKey = host.signedPreKey.keyPair.publicKey;

  return { guest, host: hostRatchet, hostSignedPreKey };
};

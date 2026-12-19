import { z } from "zod";

const KEY_LENGTH = 43;
const SIGNATURE_LENGTH = 86;
const CHAT_ID_LENGTH = 22;
const MAX_COUNTER = 2 ** 32 - 1;

/** base64url without padding, of an exact length (API spec section 1). */
const base64Url = (length: number) => z.string().regex(new RegExp(`^[A-Za-z0-9_-]{${length}}$`));

const key = base64Url(KEY_LENGTH);
const signature = base64Url(SIGNATURE_LENGTH);
const preKeyId = z.number().int().nonnegative();
const chatId = base64Url(CHAT_ID_LENGTH);
const counter = z.number().int().min(0).max(MAX_COUNTER);

// The relay checks an envelope's shape, never its contents (API spec section 3.1).
const envelopeHeader = z.strictObject({ dh: key, pn: counter, n: counter });
const x3dhHeader = z.strictObject({
  identityKey: key,
  ephemeralKey: key,
  signedPreKeyId: preKeyId,
  oneTimePreKeyId: preKeyId.exactOptional(),
});
const envelope = z.strictObject({
  header: envelopeHeader,
  ciphertext: z.string().regex(/^[A-Za-z0-9_-]+$/),
});
// Only the guest's first envelope carries the X3DH header.
const firstEnvelope = envelope.extend({ x3dh: x3dhHeader });

const bundle = z.strictObject({
  identityKey: key,
  signedPreKey: z.strictObject({ id: preKeyId, publicKey: key, signature }),
  oneTimePreKey: z.strictObject({ id: preKeyId, publicKey: key }).exactOptional(),
});

/** One schema per request event; anything that doesn't match is BAD_REQUEST. */
export const Payloads = {
  create: z.strictObject({
    lifetimeHours: z.number().int().positive(),
    bundle,
    token: key,
  }),
  getBundle: z.strictObject({ chatId }),
  join: z.strictObject({ chatId, token: key, envelope: firstEnvelope }),
  send: z.strictObject({ chatId, envelope }),
  resume: z.strictObject({ chatId, token: key }),
  leave: z.strictObject({ chatId, token: key }),
};

export type CreatePayload = z.infer<typeof Payloads.create>;
export type GetBundlePayload = z.infer<typeof Payloads.getBundle>;
export type JoinPayload = z.infer<typeof Payloads.join>;
export type SendPayload = z.infer<typeof Payloads.send>;
export type ResumePayload = z.infer<typeof Payloads.resume>;
export type LeavePayload = z.infer<typeof Payloads.leave>;

import { z } from "zod";

const KEY_LENGTH = 43;
const SIGNATURE_LENGTH = 86;

/** base64url without padding, of an exact length (API spec section 1). */
const base64Url = (length: number) => z.string().regex(new RegExp(`^[A-Za-z0-9_-]{${length}}$`));

const key = base64Url(KEY_LENGTH);
const signature = base64Url(SIGNATURE_LENGTH);
const preKeyId = z.number().int().nonnegative();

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
};

export type CreatePayload = z.infer<typeof Payloads.create>;

import { z } from 'zod';
import { userResponseSchema } from '../users';

// Response from POST /auth/magic-link/verify
export const magicLinkVerifyResponseSchema = z.object({
  user: userResponseSchema,
});
export type MagicLinkVerifyResponse = z.infer<
  typeof magicLinkVerifyResponseSchema
>;

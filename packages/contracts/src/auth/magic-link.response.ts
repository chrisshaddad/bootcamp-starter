import { z } from 'zod';

// Response from POST /auth/magic-link
export const magicLinkResponseSchema = z.object({
  success: z.boolean(),
});
export type MagicLinkResponse = z.infer<typeof magicLinkResponseSchema>;

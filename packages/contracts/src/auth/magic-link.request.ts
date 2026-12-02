import { z } from 'zod';

// Request for POST /auth/magic-link
export const magicLinkRequestSchema = z.object({
  // Normalize before validating so surrounding whitespace is not an error
  email: z.string().trim().toLowerCase().pipe(z.email()),
});
export type MagicLinkRequest = z.infer<typeof magicLinkRequestSchema>;

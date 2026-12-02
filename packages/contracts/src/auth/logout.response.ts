import { z } from 'zod';

// Response from POST /auth/logout
export const logoutResponseSchema = z.object({
  success: z.boolean(),
});
export type LogoutResponse = z.infer<typeof logoutResponseSchema>;

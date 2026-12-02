import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  APP_URL: z.url(),
  MAILPIT_URL: z.url().optional(),
});

/**
 * Fails fast at startup when the environment is misconfigured, instead of
 * surfacing later as a confusing database or Redis connection error.
 */
export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}\n\nDid you copy apps/api/.env.example to apps/api/.env?`,
    );
  }

  return { ...config, ...result.data };
}

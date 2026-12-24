import { parseEnv, parseOrigins } from '@vibe-kit/shared';
import { z } from 'zod';

const apiEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  API_URL: z.string().url().default('http://localhost:3000'),
  BETTER_AUTH_SECRET: z.string().min(16, 'BETTER_AUTH_SECRET must be at least 16 characters'),
  ADMIN_AUTH_SECRET: z.string().min(16, 'ADMIN_AUTH_SECRET must be at least 16 characters'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:4321,http://localhost:5173,http://localhost:5174'),
  COOKIE_DOMAIN: z.string().trim().optional().default(''),
});

const rawEnv = parseEnv(apiEnvSchema);

export const env = {
  ...rawEnv,
  corsOrigins: parseOrigins(rawEnv.CORS_ORIGINS),
  cookieDomain: rawEnv.COOKIE_DOMAIN.length > 0 ? rawEnv.COOKIE_DOMAIN : undefined,
};

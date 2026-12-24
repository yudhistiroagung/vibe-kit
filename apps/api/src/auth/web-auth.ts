import { accounts, getDb, sessions, users, verifications } from '@vibe-kit/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { env } from '../env';

export const webAuth = betterAuth({
  baseURL: env.API_URL,
  basePath: '/api/auth',
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(getDb(), {
    provider: 'pg',
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  trustedOrigins: env.corsOrigins,
  advanced: {
    cookiePrefix: 'web',
    ...(env.cookieDomain
      ? {
          crossSubDomainCookies: {
            enabled: true,
            domain: env.cookieDomain,
          },
        }
      : {}),
  },
});

export type WebSession = typeof webAuth.$Infer.Session;

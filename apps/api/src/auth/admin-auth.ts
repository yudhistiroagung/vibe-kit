import { adminAccounts, adminSessions, adminUsers, adminVerifications, getDb } from '@vibe-kit/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { env } from '../env';

export const adminAuth = betterAuth({
  baseURL: env.API_URL,
  basePath: '/api/admin/auth',
  secret: env.ADMIN_AUTH_SECRET,
  database: drizzleAdapter(getDb(), {
    provider: 'pg',
    schema: {
      user: adminUsers,
      session: adminSessions,
      account: adminAccounts,
      verification: adminVerifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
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
    cookiePrefix: 'admin',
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

export type AdminSession = typeof adminAuth.$Infer.Session;

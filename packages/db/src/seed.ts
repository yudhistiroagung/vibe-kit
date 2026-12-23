import { randomUUID } from "node:crypto";
import { parseEnv } from "@vibe-kit/shared";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "./client";
import { adminAccounts, adminUsers } from "./schema/admin-auth";

const seedEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  SEED_ADMIN_EMAIL: z.string().trim().email(),
  SEED_ADMIN_PASSWORD: z.string().min(8),
  SEED_ADMIN_NAME: z.string().trim().min(1).default("Super Admin"),
});

async function seed() {
  const env = parseEnv(seedEnvSchema);
  const { db, pool } = createDb(env.DATABASE_URL);

  try {
    const normalizedEmail = env.SEED_ADMIN_EMAIL.toLowerCase();
    const existing = await db
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(eq(adminUsers.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      console.log(`Seed admin already exists: ${normalizedEmail}`);
      return;
    }

    const adminId = randomUUID();
    const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);

    await db.transaction(async (tx) => {
      await tx.insert(adminUsers).values({
        id: adminId,
        name: env.SEED_ADMIN_NAME,
        email: normalizedEmail,
        emailVerified: true,
      });

      await tx.insert(adminAccounts).values({
        id: randomUUID(),
        accountId: adminId,
        providerId: "credential",
        userId: adminId,
        password: passwordHash,
      });
    });

    console.log(`Seeded initial admin user: ${normalizedEmail}`);
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error("Failed to seed database:", error);
  process.exit(1);
});

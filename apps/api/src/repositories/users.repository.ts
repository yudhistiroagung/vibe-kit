import { type Database, users } from "@vibe-kit/db";
import { count, desc } from "drizzle-orm";
import type { PageRequest } from "../lib/pagination";

export type UserSummary = Pick<
  typeof users.$inferSelect,
  "id" | "name" | "email" | "emailVerified" | "createdAt"
>;

export interface IUsersRepository {
  list(page: PageRequest): Promise<UserSummary[]>;
  countAll(): Promise<number>;
}

export class UsersRepository implements IUsersRepository {
  constructor(private readonly db: Database) {}

  async list({ limit, offset }: PageRequest): Promise<UserSummary[]> {
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async countAll(): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(users);
    return Number(row?.total ?? 0);
  }
}

import { type Database, notes } from "@vibe-kit/db";
import { and, count, desc, eq } from "drizzle-orm";

export type Note = typeof notes.$inferSelect;
export type NewNote = Pick<typeof notes.$inferInsert, "userId" | "title" | "content">;
export type NotePatch = Partial<Pick<Note, "title" | "content" | "updatedAt">>;

export interface INotesRepository {
  findAllByUser(userId: string): Promise<Note[]>;
  create(data: NewNote): Promise<Note>;
  /** Updates a note only if it belongs to `userId`. Returns `null` when not found. */
  updateForUser(userId: string, id: string, patch: NotePatch): Promise<Note | null>;
  /** Deletes a note only if it belongs to `userId`. Returns `null` when not found. */
  deleteForUser(userId: string, id: string): Promise<{ id: string } | null>;
  countAll(): Promise<number>;
}

export class NotesRepository implements INotesRepository {
  constructor(private readonly db: Database) {}

  async findAllByUser(userId: string): Promise<Note[]> {
    return this.db
      .select()
      .from(notes)
      .where(eq(notes.userId, userId))
      .orderBy(desc(notes.updatedAt));
  }

  async create(data: NewNote): Promise<Note> {
    const [created] = await this.db.insert(notes).values(data).returning();
    if (!created) {
      throw new Error("Failed to create note");
    }
    return created;
  }

  async updateForUser(userId: string, id: string, patch: NotePatch): Promise<Note | null> {
    const [updated] = await this.db
      .update(notes)
      .set(patch)
      .where(and(eq(notes.id, id), eq(notes.userId, userId)))
      .returning();
    return updated ?? null;
  }

  async deleteForUser(userId: string, id: string): Promise<{ id: string } | null> {
    const [deleted] = await this.db
      .delete(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, userId)))
      .returning({ id: notes.id });
    return deleted ?? null;
  }

  async countAll(): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(notes);
    return Number(row?.total ?? 0);
  }
}

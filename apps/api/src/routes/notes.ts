import { zValidator } from "@hono/zod-validator";
import { getDb, notes } from "@vibe-kit/db";
import { createNoteSchema, noteIdParamSchema, updateNoteSchema } from "@vibe-kit/shared";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { type WebAuthVariables, requireWebAuth } from "../middleware/auth";

export const notesRoutes = new Hono<{ Variables: WebAuthVariables }>()
  .use("*", requireWebAuth)
  .get("/", async (c) => {
    const webUser = c.get("webUser");
    const rows = await getDb()
      .select()
      .from(notes)
      .where(eq(notes.userId, webUser.id))
      .orderBy(desc(notes.updatedAt));

    return c.json({ items: rows });
  })
  .post("/", zValidator("json", createNoteSchema), async (c) => {
    const webUser = c.get("webUser");
    const body = c.req.valid("json");

    const [created] = await getDb()
      .insert(notes)
      .values({
        userId: webUser.id,
        title: body.title,
        content: body.content,
      })
      .returning();

    return c.json({ item: created }, 201);
  })
  .patch(
    "/:id",
    zValidator("param", noteIdParamSchema),
    zValidator("json", updateNoteSchema),
    async (c) => {
      const webUser = c.get("webUser");
      const { id } = c.req.valid("param");
      const body = c.req.valid("json");

      const [updated] = await getDb()
        .update(notes)
        .set({
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.content !== undefined ? { content: body.content } : {}),
          updatedAt: new Date(),
        })
        .where(and(eq(notes.id, id), eq(notes.userId, webUser.id)))
        .returning();

      if (!updated) {
        return c.json({ error: "Note not found" }, 404);
      }

      return c.json({ item: updated });
    },
  )
  .delete("/:id", zValidator("param", noteIdParamSchema), async (c) => {
    const webUser = c.get("webUser");
    const { id } = c.req.valid("param");

    const [deleted] = await getDb()
      .delete(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, webUser.id)))
      .returning({ id: notes.id });

    if (!deleted) {
      return c.json({ error: "Note not found" }, 404);
    }

    return c.json({ deleted: true, id: deleted.id });
  });

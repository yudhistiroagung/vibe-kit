import { zValidator } from "@hono/zod-validator";
import { createNoteSchema, noteIdParamSchema, updateNoteSchema } from "@vibe-kit/shared";
import { Hono } from "hono";
import { type WebAuthVariables, requireWebAuth } from "../../middleware/auth";
import type { ServiceVariables } from "../../middleware/services";

export default new Hono<{ Variables: ServiceVariables & WebAuthVariables }>()
  .use("*", requireWebAuth)
  .get("/", async (c) => {
    const items = await c.var.notesService.listForUser(c.var.webUser.id);
    return c.json({ items });
  })
  .post("/", zValidator("json", createNoteSchema), async (c) => {
    const item = await c.var.notesService.create(c.var.webUser.id, c.req.valid("json"));
    return c.json({ item }, 201);
  })
  .patch(
    "/:id",
    zValidator("param", noteIdParamSchema),
    zValidator("json", updateNoteSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const updated = await c.var.notesService.update(c.var.webUser.id, id, c.req.valid("json"));
      if (!updated) {
        return c.json({ error: "Note not found" }, 404);
      }
      return c.json({ item: updated });
    },
  )
  .delete("/:id", zValidator("param", noteIdParamSchema), async (c) => {
    const { id } = c.req.valid("param");
    const deleted = await c.var.notesService.delete(c.var.webUser.id, id);
    if (!deleted) {
      return c.json({ error: "Note not found" }, 404);
    }
    return c.json({ deleted: true, id: deleted.id });
  });

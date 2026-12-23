import { Hono } from "hono";
import type { ServiceVariables } from "../middleware/services";

export default new Hono<{ Variables: ServiceVariables }>().get("/", async (c) => {
  const result = await c.var.healthService.check();
  if (result.status === "error") {
    return c.json(result, 503);
  }
  return c.json(result, 200);
});

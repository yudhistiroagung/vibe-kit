import { getDb } from "@vibe-kit/db";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { adminAuth } from "./auth/admin-auth";
import { webAuth } from "./auth/web-auth";
import { env } from "./env";
import { adminRoutes } from "./routes/admin";
import { notesRoutes } from "./routes/notes";

export const app = new Hono();

app.use(
  "/api/*",
  cors({
    origin: (origin) => (origin && env.corsOrigins.includes(origin) ? origin : ""),
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);

// Strictly isolated auth endpoints
app.on(["POST", "GET"], "/api/auth/*", (c) => webAuth.handler(c.req.raw));

// Belt-and-suspenders guard in addition to disableSignUp: true
app.all("/api/admin/auth/sign-up/*", (c) =>
  c.json({ error: "Public admin signup is disabled" }, 403),
);
app.on(["POST", "GET"], "/api/admin/auth/*", (c) => adminAuth.handler(c.req.raw));

export const routes = app
  .get("/api/health", async (c) => {
    try {
      await getDb().execute(sql`SELECT 1`);
      return c.json({ status: "ok", database: "connected" }, 200);
    } catch (error) {
      return c.json(
        {
          status: "error",
          database: "disconnected",
          message: error instanceof Error ? error.message : "Database error",
        },
        503,
      );
    }
  })
  .route("/api/v1/notes", notesRoutes)
  .route("/api/admin", adminRoutes);

export type AppType = typeof routes;

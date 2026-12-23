import { beforeEach, describe, expect, test } from "bun:test";
import { NOTE_ID, WEB_USER_HEADER, createFakeServices, createTestApp } from "./helpers";

describe("notes routes", () => {
  let services: ReturnType<typeof createFakeServices>;
  let app: ReturnType<typeof createTestApp>;
  const auth = { [WEB_USER_HEADER]: "user-1" };
  const json = { "Content-Type": "application/json", ...auth };

  beforeEach(() => {
    services = createFakeServices();
    app = createTestApp(services);
  });

  test("rejects unauthenticated requests without calling the service", async () => {
    const res = await app.request("/api/v1/notes");
    expect(res.status).toBe(401);
    expect(services.notesService.listForUser).not.toHaveBeenCalled();
  });

  test("GET / lists notes for the signed-in user", async () => {
    const res = await app.request("/api/v1/notes", { headers: auth });
    expect(res.status).toBe(200);
    expect(services.notesService.listForUser).toHaveBeenCalledWith("user-1");
    const body = (await res.json()) as { items: unknown[] };
    expect(body.items).toHaveLength(1);
  });

  test("POST / validates the body", async () => {
    const res = await app.request("/api/v1/notes", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ title: "  ", content: "" }),
    });
    expect(res.status).toBe(400);
    expect(services.notesService.create).not.toHaveBeenCalled();
  });

  test("POST / creates a note and returns 201", async () => {
    const res = await app.request("/api/v1/notes", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ title: "Hello", content: "World" }),
    });
    expect(res.status).toBe(201);
    expect(services.notesService.create).toHaveBeenCalledWith("user-1", {
      title: "Hello",
      content: "World",
    });
  });

  test("PATCH /:id rejects invalid ids", async () => {
    const res = await app.request("/api/v1/notes/not-a-uuid", {
      method: "PATCH",
      headers: json,
      body: JSON.stringify({ title: "x" }),
    });
    expect(res.status).toBe(400);
    expect(services.notesService.update).not.toHaveBeenCalled();
  });

  test("PATCH /:id returns 404 when the service finds nothing", async () => {
    services.notesService.update.mockImplementationOnce(async () => null);
    const res = await app.request(`/api/v1/notes/${NOTE_ID}`, {
      method: "PATCH",
      headers: json,
      body: JSON.stringify({ title: "x" }),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Note not found" });
  });

  test("PATCH /:id returns the updated note", async () => {
    const res = await app.request(`/api/v1/notes/${NOTE_ID}`, {
      method: "PATCH",
      headers: json,
      body: JSON.stringify({ title: "Updated" }),
    });
    expect(res.status).toBe(200);
    expect(services.notesService.update).toHaveBeenCalledWith("user-1", NOTE_ID, {
      title: "Updated",
    });
  });

  test("DELETE /:id returns 404 when the service finds nothing", async () => {
    services.notesService.delete.mockImplementationOnce(async () => null);
    const res = await app.request(`/api/v1/notes/${NOTE_ID}`, {
      method: "DELETE",
      headers: auth,
    });
    expect(res.status).toBe(404);
  });

  test("DELETE /:id returns the deleted id", async () => {
    const res = await app.request(`/api/v1/notes/${NOTE_ID}`, {
      method: "DELETE",
      headers: auth,
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true, id: NOTE_ID });
  });
});

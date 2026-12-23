import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { INotesRepository, Note } from "../../repositories/notes.repository";
import { NotesService } from "../notes.service";

const fixedNow = new Date("2026-01-01T00:00:00.000Z");

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    userId: "user-1",
    title: "Title",
    content: "Content",
    createdAt: fixedNow,
    updatedAt: fixedNow,
    ...overrides,
  };
}

function createFakeRepository() {
  return {
    findAllByUser: mock(async (_userId: string) => [makeNote()]),
    create: mock(async (data: Parameters<INotesRepository["create"]>[0]) => makeNote(data)),
    updateForUser: mock(
      async (..._args: Parameters<INotesRepository["updateForUser"]>): Promise<Note | null> =>
        makeNote(),
    ),
    deleteForUser: mock(
      async (_userId: string, id: string): Promise<{ id: string } | null> => ({ id }),
    ),
    countAll: mock(async () => 1),
  } satisfies INotesRepository;
}

describe("NotesService", () => {
  let repo: ReturnType<typeof createFakeRepository>;
  let service: NotesService;

  beforeEach(() => {
    repo = createFakeRepository();
    service = new NotesService(repo, () => fixedNow);
  });

  test("listForUser delegates to repository scoped by user", async () => {
    const items = await service.listForUser("user-1");
    expect(repo.findAllByUser).toHaveBeenCalledWith("user-1");
    expect(items).toHaveLength(1);
  });

  test("create assigns the owner from the authenticated user", async () => {
    const note = await service.create("user-1", { title: "Hello", content: "World" });
    expect(repo.create).toHaveBeenCalledWith({
      userId: "user-1",
      title: "Hello",
      content: "World",
    });
    expect(note.title).toBe("Hello");
  });

  test("update only patches provided fields and bumps updatedAt", async () => {
    await service.update("user-1", "note-1", { title: "New title" });
    expect(repo.updateForUser).toHaveBeenCalledWith("user-1", "note-1", {
      title: "New title",
      updatedAt: fixedNow,
    });
  });

  test("update passes both fields when provided", async () => {
    await service.update("user-1", "note-1", { title: "T", content: "C" });
    expect(repo.updateForUser).toHaveBeenCalledWith("user-1", "note-1", {
      title: "T",
      content: "C",
      updatedAt: fixedNow,
    });
  });

  test("update returns null when the note is not found or not owned", async () => {
    repo.updateForUser.mockImplementationOnce(async () => null);
    expect(await service.update("user-2", "note-1", { title: "x" })).toBeNull();
  });

  test("delete returns the deleted id", async () => {
    expect(await service.delete("user-1", "note-1")).toEqual({ id: "note-1" });
    expect(repo.deleteForUser).toHaveBeenCalledWith("user-1", "note-1");
  });

  test("delete returns null when the note is not found or not owned", async () => {
    repo.deleteForUser.mockImplementationOnce(async () => null);
    expect(await service.delete("user-2", "note-1")).toBeNull();
  });
});

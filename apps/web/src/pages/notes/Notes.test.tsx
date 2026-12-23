import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NoteItem } from "../../hooks/notes";
import { apiClient } from "../../lib/api-client";
import { renderWithQueryClient } from "../../test/test-utils";
import { Notes } from "./Notes";

vi.mock("../../lib/api-client", () => ({
  apiClient: {
    api: {
      v1: {
        notes: {
          $get: vi.fn(),
          $post: vi.fn(),
          ":id": {
            $patch: vi.fn(),
            $delete: vi.fn(),
          },
        },
      },
    },
  },
}));

const sampleNote: NoteItem = {
  id: "note-1",
  title: "Meeting notes",
  content: "Discuss Q1 roadmap",
  updatedAt: "2026-12-23T10:00:00.000Z",
};

describe("Notes", () => {
  const getNotesMock = vi.mocked(apiClient.api.v1.notes.$get);
  const createNoteMock = vi.mocked(apiClient.api.v1.notes.$post);
  const updateNoteMock = vi.mocked(apiClient.api.v1.notes[":id"].$patch);
  const deleteNoteMock = vi.mocked(apiClient.api.v1.notes[":id"].$delete);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders empty state when there are no notes", async () => {
    getNotesMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] }),
    } as never);

    renderWithQueryClient(<Notes />);

    expect(
      await screen.findByText("No notes yet. Create your first note above."),
    ).toBeInTheDocument();
  });

  it("renders error alert when loading notes fails", async () => {
    getNotesMock.mockResolvedValue({ ok: false } as never);

    renderWithQueryClient(<Notes />);

    expect(
      await screen.findByText("Could not load notes. Please refresh and try again."),
    ).toBeInTheDocument();
  });

  it("shows validation errors when submitting an empty note", async () => {
    const user = userEvent.setup();
    getNotesMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] }),
    } as never);

    renderWithQueryClient(<Notes />);

    await user.click(screen.getByRole("button", { name: /create note/i }));

    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(screen.getByText("Content is required")).toBeInTheDocument();
    expect(createNoteMock).not.toHaveBeenCalled();
  });

  it("creates a new note via the form", async () => {
    const user = userEvent.setup();
    getNotesMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] }),
    } as never);
    createNoteMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "note-2" }),
    } as never);

    renderWithQueryClient(<Notes />);

    await user.type(screen.getByLabelText(/title/i), "Shopping list");
    await user.type(screen.getByLabelText(/content/i), "Milk and eggs");
    await user.click(screen.getByRole("button", { name: /create note/i }));

    await waitFor(() => {
      expect(createNoteMock).toHaveBeenCalledWith({
        json: { title: "Shopping list", content: "Milk and eggs" },
      });
    });
  });

  it("edits an existing note and saves changes", async () => {
    const user = userEvent.setup();
    getNotesMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [sampleNote] }),
    } as never);
    updateNoteMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: sampleNote.id }),
    } as never);

    renderWithQueryClient(<Notes />);

    expect(await screen.findByText("Meeting notes")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit Meeting notes" }));

    expect(screen.getByText("Edit note")).toBeInTheDocument();
    const titleInput = screen.getByLabelText(/title/i);
    expect(titleInput).toHaveValue("Meeting notes");

    await user.clear(titleInput);
    await user.type(titleInput, "Updated meeting notes");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(updateNoteMock).toHaveBeenCalledWith({
        param: { id: sampleNote.id },
        json: { title: "Updated meeting notes", content: "Discuss Q1 roadmap" },
      });
    });
  });

  it("deletes a note when clicking delete", async () => {
    const user = userEvent.setup();
    getNotesMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [sampleNote] }),
    } as never);
    deleteNoteMock.mockResolvedValue({
      ok: true,
      json: async () => ({ deleted: true }),
    } as never);

    renderWithQueryClient(<Notes />);

    expect(await screen.findByText("Meeting notes")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Meeting notes" }));

    await waitFor(() => {
      expect(deleteNoteMock).toHaveBeenCalledWith({ param: { id: sampleNote.id } });
    });
  });
});

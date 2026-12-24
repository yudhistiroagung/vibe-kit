import { act, renderHook, waitFor } from '@testing-library/react';
import { useController } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NoteItem } from '../../hooks/notes';
import { apiClient } from '../../lib/api-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useNotes } from './Notes.hook';

vi.mock('../../lib/api-client', () => ({
  apiClient: {
    api: {
      v1: {
        notes: {
          $get: vi.fn(),
          $post: vi.fn(),
          ':id': {
            $patch: vi.fn(),
            $delete: vi.fn(),
          },
        },
      },
    },
  },
}));

const sampleNote: NoteItem = {
  id: 'note-1',
  title: 'First note',
  content: 'Initial body',
  updatedAt: '2026-12-23T10:00:00.000Z',
};

function useNotesHarness() {
  const presenter = useNotes();
  const title = useController({ control: presenter.control, name: 'title' });
  const content = useController({ control: presenter.control, name: 'content' });
  return { presenter, title, content };
}

describe('useNotes', () => {
  const getNotesMock = vi.mocked(apiClient.api.v1.notes.$get);
  const createNoteMock = vi.mocked(apiClient.api.v1.notes.$post);
  const updateNoteMock = vi.mocked(apiClient.api.v1.notes[':id'].$patch);
  const deleteNoteMock = vi.mocked(apiClient.api.v1.notes[':id'].$delete);

  beforeEach(() => {
    vi.clearAllMocks();
    getNotesMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [sampleNote] }),
    } as never);
  });

  it('loads notes from the API', async () => {
    const { result } = renderHook(() => useNotesHarness(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.presenter.isLoading).toBe(false);
    });

    expect(result.current.presenter.notes).toEqual([sampleNote]);
    expect(result.current.presenter.isError).toBe(false);
  });

  it('creates a new note and resets form fields on success', async () => {
    createNoteMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'note-2' }),
    } as never);

    const { result } = renderHook(() => useNotesHarness(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.presenter.isLoading).toBe(false);
    });

    act(() => {
      result.current.title.field.onChange('New note');
      result.current.content.field.onChange('Some content');
    });

    await act(async () => {
      await result.current.presenter.handleSubmit();
    });

    await waitFor(() => {
      expect(createNoteMock).toHaveBeenCalledWith({
        json: { title: 'New note', content: 'Some content' },
      });
    });

    await waitFor(() => {
      expect(result.current.title.field.value).toBe('');
      expect(result.current.content.field.value).toBe('');
    });
  });

  it('populates form when starting edit, updates note on submit, and resets edit state', async () => {
    updateNoteMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: sampleNote.id }),
    } as never);

    const { result } = renderHook(() => useNotesHarness(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.presenter.isLoading).toBe(false);
    });

    act(() => {
      result.current.presenter.startEdit(sampleNote);
    });

    expect(result.current.presenter.editingNote).toEqual(sampleNote);
    expect(result.current.title.field.value).toBe(sampleNote.title);
    expect(result.current.content.field.value).toBe(sampleNote.content);

    act(() => {
      result.current.title.field.onChange('Updated title');
    });

    await act(async () => {
      await result.current.presenter.handleSubmit();
    });

    await waitFor(() => {
      expect(updateNoteMock).toHaveBeenCalledWith({
        param: { id: sampleNote.id },
        json: { title: 'Updated title', content: sampleNote.content },
      });
    });

    await waitFor(() => {
      expect(result.current.presenter.editingNote).toBeNull();
      expect(result.current.title.field.value).toBe('');
    });
  });

  it('cancels edit mode and resets form', async () => {
    const { result } = renderHook(() => useNotesHarness(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.presenter.startEdit(sampleNote);
    });
    expect(result.current.presenter.editingNote).toEqual(sampleNote);

    act(() => {
      result.current.presenter.cancelEdit();
    });

    expect(result.current.presenter.editingNote).toBeNull();
    expect(result.current.title.field.value).toBe('');
    expect(result.current.content.field.value).toBe('');
  });

  it('deletes a note and exposes actionError when delete fails', async () => {
    deleteNoteMock.mockResolvedValueOnce({ ok: false } as never);

    const { result } = renderHook(() => useNotesHarness(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.presenter.deleteNote(sampleNote.id);
    });

    await waitFor(() => {
      expect(result.current.presenter.actionError).toBe('Failed to delete note');
    });

    expect(deleteNoteMock).toHaveBeenCalledWith({ param: { id: sampleNote.id } });
  });
});

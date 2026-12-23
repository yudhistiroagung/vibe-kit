import { zodResolver } from "@hookform/resolvers/zod";
import { type CreateNoteInput, createNoteSchema } from "@vibe-kit/shared";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  type NoteItem,
  useCreateNote,
  useDeleteNote,
  useGetNotes,
  useUpdateNote,
} from "../../hooks/notes";

export function useNotes() {
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  const form = useForm<CreateNoteInput>({
    resolver: zodResolver(createNoteSchema),
    defaultValues: { title: "", content: "" },
  });

  const notesQuery = useGetNotes();
  const createMutation = useCreateNote();
  const updateMutation = useUpdateNote();
  const deleteMutation = useDeleteNote();

  function clearActionErrors() {
    createMutation.reset();
    updateMutation.reset();
    deleteMutation.reset();
  }

  function startEdit(note: NoteItem) {
    clearActionErrors();
    setEditingNote(note);
    form.reset({ title: note.title, content: note.content });
  }

  function cancelEdit() {
    clearActionErrors();
    setEditingNote(null);
    form.reset({ title: "", content: "" });
  }

  function deleteNote(id: string) {
    clearActionErrors();
    deleteMutation.mutate(id);
  }

  function onSubmit(values: CreateNoteInput) {
    clearActionErrors();
    if (editingNote) {
      updateMutation.mutate(
        { id: editingNote.id, values },
        {
          onSuccess: () => {
            setEditingNote(null);
            form.reset({ title: "", content: "" });
          },
        },
      );
    } else {
      createMutation.mutate(values, {
        onSuccess: () => {
          form.reset({ title: "", content: "" });
        },
      });
    }
  }

  const actionError =
    createMutation.error?.message ??
    updateMutation.error?.message ??
    deleteMutation.error?.message ??
    null;

  return {
    notes: notesQuery.data ?? [],
    isLoading: notesQuery.isLoading,
    isError: notesQuery.isError,
    editingNote,
    actionError,
    control: form.control,
    isSaving: createMutation.isPending || updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    startEdit,
    cancelEdit,
    deleteNote,
    handleSubmit: form.handleSubmit(onSubmit),
  };
}

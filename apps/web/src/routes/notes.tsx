import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { type CreateNoteInput, createNoteSchema } from "@vibe-kit/shared";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldError,
  Input,
  Label,
  Textarea,
} from "@vibe-kit/ui-kit";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { apiClient } from "../lib/api-client";
import { webAuthClient } from "../lib/auth-client";

export const Route = createFileRoute("/notes")({
  beforeLoad: async () => {
    const { data } = await webAuthClient.getSession();
    if (!data?.session) {
      throw redirect({ to: "/login" });
    }
  },
  component: NotesPage,
});

interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

function NotesPage() {
  const queryClient = useQueryClient();
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const form = useForm<CreateNoteInput>({
    resolver: zodResolver(createNoteSchema),
    defaultValues: { title: "", content: "" },
  });

  const notesQuery = useQuery({
    queryKey: ["notes"],
    queryFn: async () => {
      const res = await apiClient.api.v1.notes.$get();
      if (!res.ok) {
        throw new Error("Failed to load notes");
      }
      const data = await res.json();
      return data.items as NoteItem[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: CreateNoteInput) => {
      const res = await apiClient.api.v1.notes.$post({ json: values });
      if (!res.ok) {
        throw new Error("Failed to create note");
      }
      return res.json();
    },
    onSuccess: async () => {
      form.reset({ title: "", content: "" });
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (err) => setActionError(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: CreateNoteInput }) => {
      const res = await apiClient.api.v1.notes[":id"].$patch({
        param: { id },
        json: values,
      });
      if (!res.ok) {
        throw new Error("Failed to update note");
      }
      return res.json();
    },
    onSuccess: async () => {
      setEditingNote(null);
      form.reset({ title: "", content: "" });
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (err) => setActionError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.api.v1.notes[":id"].$delete({ param: { id } });
      if (!res.ok) {
        throw new Error("Failed to delete note");
      }
      return res.json();
    },
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (err) => setActionError(err.message),
  });

  function startEdit(note: NoteItem) {
    setEditingNote(note);
    form.reset({ title: note.title, content: note.content });
  }

  function cancelEdit() {
    setEditingNote(null);
    form.reset({ title: "", content: "" });
  }

  function onSubmit(values: CreateNoteInput) {
    if (editingNote) {
      updateMutation.mutate({ id: editingNote.id, values });
    } else {
      createMutation.mutate(values);
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
        <p className="text-sm text-muted-foreground">
          End-to-end vertical slice: React Hook Form + Zod + Hono RPC + TanStack Query + Drizzle.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{editingNote ? "Edit note" : "New note"}</CardTitle>
          <CardDescription>
            {editingNote ? "Update your selected note below." : "Add a note to your account."}
          </CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" placeholder="Note title" {...form.register("title")} />
              <FieldError message={form.formState.errors.title?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="content">Content</Label>
              <Textarea
                id="content"
                placeholder="Write something..."
                {...form.register("content")}
              />
              <FieldError message={form.formState.errors.content?.message} />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : editingNote ? "Save changes" : "Create note"}
              </Button>
              {editingNote ? (
                <Button type="button" variant="outline" onClick={cancelEdit}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </CardContent>
        </form>
      </Card>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Your notes</h2>
        {notesQuery.isLoading ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Loading notes...
            </CardContent>
          </Card>
        ) : notesQuery.isError ? (
          <Alert variant="destructive">Could not load notes. Please refresh and try again.</Alert>
        ) : (notesQuery.data?.length ?? 0) === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No notes yet. Create your first note above.
            </CardContent>
          </Card>
        ) : (
          notesQuery.data?.map((note) => (
            <Card key={note.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1">
                  <CardTitle className="text-base">{note.title}</CardTitle>
                  <CardDescription>
                    Updated {new Date(note.updatedAt).toLocaleString()}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${note.title}`}
                    onClick={() => startEdit(note)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${note.title}`}
                    onClick={() => deleteMutation.mutate(note.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{note.content}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

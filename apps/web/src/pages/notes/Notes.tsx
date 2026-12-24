import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormInput,
  FormTextarea,
} from '@vibe-kit/ui-kit';
import { Pencil, Trash2 } from 'lucide-react';
import { useNotes } from './Notes.hook';

export function Notes() {
  const {
    notes,
    isLoading,
    isError,
    editingNote,
    actionError,
    control,
    isSaving,
    isDeleting,
    startEdit,
    cancelEdit,
    deleteNote,
    handleSubmit,
  } = useNotes();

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
          <CardTitle>{editingNote ? 'Edit note' : 'New note'}</CardTitle>
          <CardDescription>
            {editingNote ? 'Update your selected note below.' : 'Add a note to your account.'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}
            <FormInput control={control} name="title" label="Title" placeholder="Note title" />
            <FormTextarea
              control={control}
              name="content"
              label="Content"
              placeholder="Write something..."
            />
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingNote ? 'Save changes' : 'Create note'}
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
        {isLoading ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Loading notes...
            </CardContent>
          </Card>
        ) : isError ? (
          <Alert variant="destructive">Could not load notes. Please refresh and try again.</Alert>
        ) : notes.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No notes yet. Create your first note above.
            </CardContent>
          </Card>
        ) : (
          notes.map((note) => (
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
                    onClick={() => deleteNote(note.id)}
                    disabled={isDeleting}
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

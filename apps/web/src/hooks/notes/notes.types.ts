import type { CreateNoteInput } from '@vibe-kit/shared';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface UpdateNoteVariables {
  id: string;
  values: CreateNoteInput;
}

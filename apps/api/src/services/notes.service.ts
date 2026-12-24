import type { CreateNoteInput, UpdateNoteInput } from '@vibe-kit/shared';
import type { INotesRepository, Note, NotePatch } from '../repositories/notes.repository';

export interface INotesService {
  listForUser(userId: string): Promise<Note[]>;
  create(userId: string, input: CreateNoteInput): Promise<Note>;
  /** Returns `null` when the note does not exist or is not owned by `userId`. */
  update(userId: string, id: string, input: UpdateNoteInput): Promise<Note | null>;
  /** Returns `null` when the note does not exist or is not owned by `userId`. */
  delete(userId: string, id: string): Promise<{ id: string } | null>;
}

export class NotesService implements INotesService {
  constructor(
    private readonly notesRepository: INotesRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  listForUser(userId: string): Promise<Note[]> {
    return this.notesRepository.findAllByUser(userId);
  }

  create(userId: string, input: CreateNoteInput): Promise<Note> {
    return this.notesRepository.create({
      userId,
      title: input.title,
      content: input.content,
    });
  }

  update(userId: string, id: string, input: UpdateNoteInput): Promise<Note | null> {
    const patch: NotePatch = { updatedAt: this.now() };
    if (input.title !== undefined) patch.title = input.title;
    if (input.content !== undefined) patch.content = input.content;

    return this.notesRepository.updateForUser(userId, id, patch);
  }

  delete(userId: string, id: string): Promise<{ id: string } | null> {
    return this.notesRepository.deleteForUser(userId, id);
  }
}

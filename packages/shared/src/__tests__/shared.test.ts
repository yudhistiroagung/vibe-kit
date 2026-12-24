import { describe, expect, test } from 'bun:test';
import { z } from 'zod';
import { createNoteSchema, parseEnv, parseOrigins, updateNoteSchema } from '../index';

describe('notes schemas', () => {
  test('trims valid note title and content', () => {
    const parsed = createNoteSchema.parse({
      title: '  Hello  ',
      content: '  Body text  ',
    });
    expect(parsed).toEqual({ title: 'Hello', content: 'Body text' });
  });

  test('rejects missing or oversized fields', () => {
    expect(() => createNoteSchema.parse({ title: '   ', content: 'ok' })).toThrow();
    expect(() => createNoteSchema.parse({ title: 'a'.repeat(121), content: 'ok' })).toThrow();
    expect(() => updateNoteSchema.parse({})).toThrow();
  });
});

describe('env helpers', () => {
  test('fails with descriptive error naming missing variables', () => {
    const schema = z.object({
      DATABASE_URL: z.string().url(),
      API_PORT: z.coerce.number().int(),
    });

    expect(() => parseEnv(schema, { API_PORT: 'not-a-number' })).toThrow(/DATABASE_URL/);
    expect(() => parseEnv(schema, { API_PORT: 'not-a-number' })).toThrow(/API_PORT/);
  });

  test('parses comma-separated origins', () => {
    expect(parseOrigins('http://localhost:5173, http://localhost:5174 ,')).toEqual([
      'http://localhost:5173',
      'http://localhost:5174',
    ]);
  });
});

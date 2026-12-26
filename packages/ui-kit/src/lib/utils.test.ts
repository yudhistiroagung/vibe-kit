import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('joins multiple class names', () => {
    expect(cn('flex', 'items-center', 'gap-2')).toBe('flex items-center gap-2');
  });

  it('ignores falsy values', () => {
    expect(cn('base', false, null, undefined, '', 'active')).toBe('base active');
  });

  it('resolves conflicting Tailwind utility classes', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
    expect(cn('text-sm', 'text-lg')).toBe('text-lg');
  });

  it('supports array and object inputs', () => {
    expect(cn(['px-2', 'font-medium'], { hidden: false, block: true })).toBe(
      'px-2 font-medium block',
    );
  });
});

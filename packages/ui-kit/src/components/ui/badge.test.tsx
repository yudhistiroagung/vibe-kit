import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge, badgeVariants } from './badge';

describe('Badge', () => {
  it('renders a span with default variant styles', () => {
    render(<Badge>New</Badge>);

    const badge = screen.getByText('New');
    expect(badge.tagName).toBe('SPAN');
    expect(badge).toHaveClass('bg-primary', 'text-primary-foreground');
  });

  it.each([
    ['default', 'bg-primary'],
    ['secondary', 'bg-secondary'],
    ['destructive', 'bg-destructive'],
    ['outline', 'border-border'],
    ['success', 'bg-emerald-50'],
    ['warning', 'bg-amber-50'],
  ] as const)('applies %s variant classes', (variant, expectedClass) => {
    render(<Badge variant={variant}>{variant}</Badge>);

    expect(screen.getByText(variant)).toHaveClass(expectedClass);
  });

  it('merges custom className and forwards HTML attributes', () => {
    render(
      <Badge className="uppercase px-4" data-testid="status-badge" title="Status">
        Active
      </Badge>,
    );

    const badge = screen.getByTestId('status-badge');
    expect(badge).toHaveAttribute('title', 'Status');
    expect(badge).toHaveClass('uppercase', 'px-4');
    expect(badge).not.toHaveClass('px-2');
  });
});

describe('badgeVariants', () => {
  it('returns variant classes directly', () => {
    expect(badgeVariants({ variant: 'success' })).toContain('text-emerald-700');
    expect(badgeVariants({ variant: 'warning' })).toContain('text-amber-700');
  });
});

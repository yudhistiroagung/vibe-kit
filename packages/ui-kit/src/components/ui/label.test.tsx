import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Label } from './label';

describe('Label', () => {
  it('associates label with an input via htmlFor and id', () => {
    render(
      <div>
        <Label htmlFor="username" className="text-base" data-testid="username-label">
          Username
        </Label>
        <input id="username" />
      </div>,
    );

    const label = screen.getByTestId('username-label');
    expect(label.tagName).toBe('LABEL');
    expect(label).toHaveClass('font-medium', 'text-base');
    expect(label).not.toHaveClass('text-sm');

    const input = screen.getByLabelText('Username');
    expect(input).toHaveAttribute('id', 'username');
  });
});

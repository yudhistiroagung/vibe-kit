import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from './input';

describe('Input', () => {
  it('renders an input with forwarded attributes and ref', () => {
    const ref = createRef<HTMLInputElement>();

    render(
      <Input
        ref={ref}
        type="email"
        placeholder="you@example.com"
        aria-invalid="true"
        disabled
        className="h-12"
      />,
    );

    const input = screen.getByPlaceholderText('you@example.com');
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeDisabled();
    expect(input).toHaveClass('h-12');
    expect(input).not.toHaveClass('h-9');
    expect(ref.current).toBe(input);
  });

  it('handles typing and triggers onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Input placeholder="Name" onChange={onChange} />);

    const input = screen.getByPlaceholderText('Name');
    await user.type(input, 'Ada');

    expect(input).toHaveValue('Ada');
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});

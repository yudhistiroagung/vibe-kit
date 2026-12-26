import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Textarea } from './textarea';

describe('Textarea', () => {
  it('renders a textarea with forwarded attributes and ref', () => {
    const ref = createRef<HTMLTextAreaElement>();

    render(
      <Textarea
        ref={ref}
        placeholder="Write a note"
        rows={5}
        aria-invalid="true"
        disabled
        className="min-h-[120px]"
      />,
    );

    const textarea = screen.getByPlaceholderText('Write a note');
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '5');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveClass('min-h-[120px]');
    expect(textarea).not.toHaveClass('min-h-[88px]');
    expect(ref.current).toBe(textarea);
  });

  it('handles typing and triggers onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Textarea placeholder="Details" onChange={onChange} />);

    const textarea = screen.getByPlaceholderText('Details');
    await user.type(textarea, 'Hi');

    expect(textarea).toHaveValue('Hi');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, buttonVariants } from './button';

describe('Button', () => {
  it('renders a button and handles click events', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveClass('bg-primary', 'h-9', 'px-4');

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not trigger onClick when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Disabled' });
    expect(button).toBeDisabled();

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    ['default', 'bg-primary'],
    ['destructive', 'bg-destructive'],
    ['outline', 'border-input'],
    ['secondary', 'bg-secondary'],
    ['ghost', 'hover:bg-accent'],
    ['link', 'underline-offset-4'],
  ] as const)('applies %s variant classes', (variant, expectedClass) => {
    render(<Button variant={variant}>{variant}</Button>);

    expect(screen.getByRole('button', { name: variant })).toHaveClass(expectedClass);
  });

  it.each([
    ['default', 'h-9'],
    ['sm', 'h-8'],
    ['lg', 'h-10'],
    ['icon', 'size-9'],
  ] as const)('applies %s size classes', (size, expectedClass) => {
    render(<Button size={size}>{size}</Button>);

    expect(screen.getByRole('button', { name: size })).toHaveClass(expectedClass);
  });

  it('merges custom className', () => {
    render(<Button className="w-full px-8">Wide</Button>);

    const button = screen.getByRole('button', { name: 'Wide' });
    expect(button).toHaveClass('w-full', 'px-8');
    expect(button).not.toHaveClass('px-4');
  });

  it('renders child element via Radix Slot when asChild is true', () => {
    render(
      <Button asChild variant="outline" size="sm">
        <a href="/docs">Docs</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', '/docs');
    expect(link).toHaveClass('border-input', 'h-8');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('buttonVariants', () => {
  it('returns expected class strings for variant and size combinations', () => {
    const classes = buttonVariants({ variant: 'destructive', size: 'lg' });
    expect(classes).toContain('bg-destructive');
    expect(classes).toContain('h-10');
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Separator } from './separator';

describe('Separator', () => {
  it('renders a decorative horizontal separator by default', () => {
    render(<Separator data-testid="sep" />);

    const separator = screen.getByTestId('sep');
    expect(separator).toHaveAttribute('role', 'none');
    expect(separator).toHaveAttribute('data-orientation', 'horizontal');
    expect(separator).toHaveClass('h-[1px]', 'w-full', 'bg-border');
  });

  it('renders a vertical separator when orientation is vertical', () => {
    render(<Separator data-testid="sep" orientation="vertical" />);

    const separator = screen.getByTestId('sep');
    expect(separator).toHaveAttribute('data-orientation', 'vertical');
    expect(separator).toHaveClass('h-full', 'w-[1px]');
  });

  it('exposes separator role and aria-orientation when not decorative', () => {
    render(<Separator decorative={false} orientation="vertical" />);

    const separator = screen.getByRole('separator');
    expect(separator).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('merges custom className', () => {
    render(<Separator data-testid="sep" className="my-4 bg-red-500" />);

    const separator = screen.getByTestId('sep');
    expect(separator).toHaveClass('my-4', 'bg-red-500');
    expect(separator).not.toHaveClass('bg-border');
  });
});

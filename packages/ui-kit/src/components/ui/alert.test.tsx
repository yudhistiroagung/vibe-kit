import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Alert, FieldError } from './alert';

describe('Alert', () => {
  it('renders with role="alert" and default variant styles', () => {
    render(<Alert>Something happened</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Something happened');
    expect(alert).toHaveClass('bg-background', 'text-foreground', 'border-border');
  });

  it('applies destructive variant styles', () => {
    render(<Alert variant="destructive">Error occurred</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('text-destructive', 'border-destructive/40', 'bg-destructive/5');
  });

  it('merges custom className and forwards HTML attributes', () => {
    render(
      <Alert className="mt-4 px-2" data-testid="custom-alert" id="alert-1">
        Heads up
      </Alert>,
    );

    const alert = screen.getByTestId('custom-alert');
    expect(alert).toHaveAttribute('id', 'alert-1');
    expect(alert).toHaveClass('mt-4', 'px-2');
    expect(alert).not.toHaveClass('px-4');
  });
});

describe('FieldError', () => {
  it('returns null when message is undefined or empty', () => {
    const { container, rerender } = render(<FieldError />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FieldError message="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders error paragraph with alert role, id, and merged className', () => {
    render(<FieldError id="email-error" message="Email is required" className="font-medium" />);

    const error = screen.getByRole('alert');
    expect(error.tagName).toBe('P');
    expect(error).toHaveAttribute('id', 'email-error');
    expect(error).toHaveTextContent('Email is required');
    expect(error).toHaveClass('text-xs', 'text-destructive', 'font-medium');
  });
});

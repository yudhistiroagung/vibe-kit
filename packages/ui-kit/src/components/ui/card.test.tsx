import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

describe('Card', () => {
  it('renders all composed card slots with semantic elements', () => {
    render(
      <Card data-testid="card" className="max-w-md">
        <CardHeader className="p-4">
          <CardTitle className="text-xl">Title</CardTitle>
          <CardDescription className="italic">Description</CardDescription>
        </CardHeader>
        <CardContent className="text-sm">Body content</CardContent>
        <CardFooter className="justify-end">Footer action</CardFooter>
      </Card>,
    );

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('rounded-xl', 'border-border', 'max-w-md');

    const title = screen.getByRole('heading', { level: 3, name: 'Title' });
    expect(title).toHaveClass('font-semibold', 'text-xl');

    const description = screen.getByText('Description');
    expect(description.tagName).toBe('P');
    expect(description).toHaveClass('text-muted-foreground', 'italic');

    const header = title.parentElement;
    expect(header).toHaveClass('flex', 'flex-col', 'p-4');
    expect(header).not.toHaveClass('p-6');

    expect(screen.getByText('Body content')).toHaveClass('p-6', 'pt-0', 'text-sm');
    expect(screen.getByText('Footer action')).toHaveClass('flex', 'items-center', 'justify-end');
  });
});

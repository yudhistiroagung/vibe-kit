import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

describe('Table', () => {
  it('renders composed table elements inside an overflow wrapper', () => {
    render(
      <Table className="min-w-full">
        <TableHeader className="bg-muted">
          <TableRow className="header-row">
            <TableHead className="w-40">Name</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y">
          <TableRow data-state="selected" className="selected-row">
            <TableCell className="font-bold">Alpha</TableCell>
            <TableCell>Active</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const table = screen.getByRole('table');
    expect(table).toHaveClass('w-full', 'text-sm', 'min-w-full');
    expect(table.parentElement).toHaveClass('overflow-x-auto');

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveClass('header-row');
    expect(rows[0]?.parentElement).toHaveClass('bg-muted');
    expect(rows[1]).toHaveAttribute('data-state', 'selected');
    expect(rows[1]).toHaveClass('selected-row');
    expect(rows[1]?.parentElement).toHaveClass('divide-y');

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveClass('w-40');
    expect(screen.getByRole('columnheader', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Alpha' })).toHaveClass('font-bold');
    expect(screen.getByRole('cell', { name: 'Active' })).toBeInTheDocument();
  });
});

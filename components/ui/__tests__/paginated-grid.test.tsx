import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { PaginatedGrid } from '@/components/ui/paginated-grid';

function makeItems(count: number) {
  return Array.from({ length: count }, (_, index) => (
    <p key={index}>{`Item ${index + 1}`}</p>
  ));
}

describe('PaginatedGrid', () => {
  it('renders every item without pagination when the list is short', () => {
    render(
      <PaginatedGrid
        items={makeItems(4)}
        pageSize={6}
        itemNoun="stops"
        label="Test pagination"
      />
    );

    expect(screen.getByText('Item 4')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Test pagination' })).not.toBeInTheDocument();
  });

  it('splits long lists across pages', () => {
    render(
      <PaginatedGrid
        items={makeItems(14)}
        pageSize={6}
        itemNoun="stops"
        label="Test pagination"
      />
    );

    expect(screen.getByText('Item 6')).toBeInTheDocument();
    expect(screen.queryByText('Item 7')).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 1–6 of 14 stops/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByText('Item 7')).toBeInTheDocument();
    expect(screen.queryByText('Item 6')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(screen.getByText('Item 14')).toBeInTheDocument();
    expect(screen.queryByText('Item 12')).not.toBeInTheDocument();
  });

  it('renders a list wrapper when requested', () => {
    const { container } = render(
      <PaginatedGrid
        as="ul"
        id="grid-id"
        items={makeItems(3).map((item, index) => (
          <li key={index}>{item}</li>
        ))}
        itemNoun="stops"
        label="Test pagination"
      />
    );

    const list = container.querySelector('ul#grid-id');
    expect(list).not.toBeNull();
    expect(list?.querySelectorAll('li')).toHaveLength(3);
  });
});

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Pagination, buildPageItems } from '@/components/ui/pagination';

describe('buildPageItems', () => {
  it('lists every page when there are seven or fewer', () => {
    expect(buildPageItems(1, 1)).toEqual([1]);
    expect(buildPageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('windows the list around the current page', () => {
    expect(buildPageItems(1, 11)).toEqual([1, 2, 0, 11]);
    expect(buildPageItems(6, 11)).toEqual([1, 0, 5, 6, 7, 0, 11]);
    expect(buildPageItems(11, 11)).toEqual([1, 0, 10, 11]);
  });
});

describe('Pagination', () => {
  const baseProps = {
    totalPages: 11,
    totalItems: 125,
    pageSize: 12,
    itemNoun: 'breweries',
    label: 'Brewery directory pagination',
  };

  it('renders nothing for a single page', () => {
    const { container } = render(
      <Pagination {...baseProps} currentPage={1} totalPages={1} totalItems={5} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('summarises the visible range', () => {
    render(<Pagination {...baseProps} currentPage={2} />);
    expect(screen.getByText(/Showing 13–24 of 125 breweries/)).toBeInTheDocument();
  });

  it('marks the active page and disables the previous control on page one', () => {
    render(<Pagination {...baseProps} currentPage={1} />);
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.queryByRole('button', { name: 'Previous page' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
  });

  it('requests the next and previous pages', () => {
    const onPageChange = vi.fn();
    render(<Pagination {...baseProps} currentPage={3} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(4);

    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);

    fireEvent.click(screen.getByRole('button', { name: 'Page 11' }));
    expect(onPageChange).toHaveBeenLastCalledWith(11);
  });

  it('renders links when a page href builder is supplied', () => {
    render(
      <Pagination
        {...baseProps}
        currentPage={2}
        getPageHref={(page) => `/breweries?page=${page}`}
      />
    );

    expect(screen.getByRole('link', { name: 'Page 3' })).toHaveAttribute(
      'href',
      '/breweries?page=3'
    );
    expect(screen.getByRole('link', { name: 'Next page' })).toHaveAttribute(
      'href',
      '/breweries?page=3'
    );
  });

  it('renders the compact variant with a page counter', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        {...baseProps}
        currentPage={2}
        variant="compact"
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByText('Page 2 of 11')).toBeInTheDocument();
    expect(screen.getByText(/Showing 13–24 of 125 breweries/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});

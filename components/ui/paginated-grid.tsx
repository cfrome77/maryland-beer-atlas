'use client';

import React, { useState } from 'react';
import { Pagination } from '@/components/ui/pagination';

export interface PaginatedGridProps {
  items: React.ReactNode[];
  pageSize?: number;
  itemNoun: string;
  label: string;
  className?: string;
  /** Wrapper element; use `ul` when items are list items. */
  as?: 'div' | 'ul';
  /** Rendered as the wrapper id and used as the scroll target on page change. */
  id?: string;
}

export function PaginatedGrid({
  items,
  pageSize = 12,
  itemNoun,
  label,
  className,
  as = 'div',
  id,
}: PaginatedGridProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const visibleItems = items.slice(start, start + pageSize);

  const Wrapper = as;

  return (
    <>
      <Wrapper id={id} className={className}>
        {visibleItems.map((item, index) => (
          <React.Fragment key={index}>{item}</React.Fragment>
        ))}
      </Wrapper>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={items.length}
        pageSize={pageSize}
        itemNoun={itemNoun}
        label={label}
        onPageChange={setPage}
        scrollTargetId={id}
      />
    </>
  );
}

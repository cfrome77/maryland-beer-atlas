import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const ELLIPSIS = 0;

/** Windowed page list: 1 … 4 5 6 … 12 */
export function buildPageItems(currentPage: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: number[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push(ELLIPSIS);
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < totalPages - 1) pages.push(ELLIPSIS);
  pages.push(totalPages);

  return pages;
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  /** Plural noun used in the "Showing 1–12 of 125 …" summary. */
  itemNoun: string;
  /** Accessible name for the navigation landmark. */
  label: string;
  /** Client-side pagination handler. */
  onPageChange?: (page: number) => void;
  /** Link-based pagination (server components). */
  getPageHref?: (page: number) => string;
  scrollTargetId?: string;
  variant?: 'full' | 'compact';
  /** Hide the range summary when the page already shows one. */
  showSummary?: boolean;
  className?: string;
}

const buttonBase =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-40';
const idleStyles =
  'border-zinc-200 bg-white text-zinc-700 hover:border-amber-400 hover:text-amber-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-amber-500 dark:hover:text-amber-400';
const activeStyles = 'border-amber-500 bg-amber-500 text-zinc-950';
const disabledStyles =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-bold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400';

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemNoun,
  label,
  onPageChange,
  getPageHref,
  scrollTargetId,
  variant = 'full',
  showSummary = true,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const page = Math.min(Math.max(currentPage, 1), totalPages);
  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);

  const goTo = (next: number) => {
    const target = Math.min(Math.max(next, 1), totalPages);
    if (target === page) return;
    onPageChange?.(target);
    if (scrollTargetId && typeof document !== 'undefined') {
      const reduceMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document
        .getElementById(scrollTargetId)
        ?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const renderControl = (
    target: number,
    content: React.ReactNode,
    ariaLabel: string,
    extraClassName?: string
  ) => {
    const active = target === page;
    const href = getPageHref?.(target);

    if (href) {
      return (
        <Link
          href={href}
          aria-label={ariaLabel}
          aria-current={active ? 'page' : undefined}
          className={cn(buttonBase, active ? activeStyles : idleStyles, extraClassName)}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={() => goTo(target)}
        aria-label={ariaLabel}
        aria-current={active ? 'page' : undefined}
        className={cn(buttonBase, active ? activeStyles : idleStyles, extraClassName)}
      >
        {content}
      </button>
    );
  };

  const renderEdge = (
    target: number,
    content: React.ReactNode,
    ariaLabel: string,
    disabled: boolean
  ) => {
    const href = getPageHref?.(target);

    if (disabled) {
      return (
        <span aria-hidden="true" className={disabledStyles}>
          {content}
        </span>
      );
    }

    if (href) {
      return (
        <Link href={href} aria-label={ariaLabel} className={cn(buttonBase, idleStyles)}>
          {content}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={() => goTo(target)}
        aria-label={ariaLabel}
        className={cn(buttonBase, idleStyles)}
      >
        {content}
      </button>
    );
  };

  const summary = !showSummary ? null : (
    <p
      aria-live="polite"
      className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400"
    >
      Showing {firstItem}&ndash;{lastItem} of {totalItems} {itemNoun}
    </p>
  );

  if (variant === 'compact') {
    return (
      <nav
        aria-label={label}
        className={cn(
          'flex items-center justify-between gap-2 border-t border-zinc-100 px-3 py-2 dark:border-zinc-850',
          className
        )}
      >
        {renderEdge(
          page - 1,
          <>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Previous page</span>
          </>,
          'Previous page',
          page === 1
        )}
        <div className="text-center">
          {summary}
          <p className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
            Page {page} of {totalPages}
          </p>
        </div>
        {renderEdge(
          page + 1,
          <>
            <span className="sr-only">Next page</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </>,
          'Next page',
          page === totalPages
        )}
      </nav>
    );
  }

  return (
    <nav
      aria-label={label}
      className={cn('mt-10 flex flex-col items-center gap-3', className)}
    >
      {summary}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {renderEdge(
          page - 1,
          <>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </>,
          'Previous page',
          page === 1
        )}

        {/* Numbered pages need room; narrow screens get the page counter instead. */}
        <p className="text-xs font-bold text-zinc-700 sm:hidden dark:text-zinc-300">
          Page {page} of {totalPages}
        </p>

        {buildPageItems(page, totalPages).map((item, index) =>
          item === ELLIPSIS ? (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="hidden px-1 text-xs font-bold text-zinc-400 sm:inline"
            >
              &hellip;
            </span>
          ) : (
            <React.Fragment key={item}>
              {renderControl(item, item, `Page ${item}`, 'hidden sm:inline-flex')}
            </React.Fragment>
          )
        )}

        {renderEdge(
          page + 1,
          <>
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </>,
          'Next page',
          page === totalPages
        )}
      </div>
    </nav>
  );
}

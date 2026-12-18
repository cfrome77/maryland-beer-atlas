'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Beer, Map, Compass, BookOpen, Menu, Route, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { openTripDrawer } from '@/lib/trip/drawer';
import {
  getTripServerSnapshot,
  getTripSnapshot,
  subscribeToTrip,
} from '@/lib/trip/store';

interface NavLink {
  href: string;
  label: string;
  icon: React.ReactNode;
}

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const trip = useSyncExternalStore(
    subscribeToTrip,
    getTripSnapshot,
    getTripServerSnapshot
  );

  const navLinks: NavLink[] = [
    { href: '/breweries', label: 'Breweries', icon: <Beer className="w-4 h-4 shrink-0" /> },
    { href: '/map', label: 'Map', icon: <Map className="w-4 h-4 shrink-0" /> },
    { href: '/trails', label: 'Trails', icon: <Compass className="w-4 h-4 shrink-0" /> },
    { href: '/guides', label: 'Guides', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname?.startsWith(href);
  };

  const stopLabel = trip.length === 1 ? 'stop' : 'stops';
  // WCAG 2.5.3: the accessible name must contain the visible label ("My Trail 0").
  const trailLabel = `My Trail ${trip.length} ${stopLabel} — open trail planner`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-emerald-950/10 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md shadow-sm transition-all">
      {/* Visual Adventure Accent Line: Deep forest green to warm amber */}
      <div className="h-1 w-full bg-gradient-to-r from-emerald-700 via-amber-500 to-amber-600" />

      <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between max-w-6xl">
        {/* Brand/Logo */}
        <Link
          href="/"
          className="flex items-center space-x-2.5 text-zinc-900 dark:text-zinc-50 group focus-visible:outline-2 focus-visible:outline-amber-500 rounded-lg p-1"
          aria-label="Maryland Beer Atlas Home"
        >
          <div className="bg-emerald-800 text-amber-400 p-2 rounded-xl group-hover:bg-emerald-900 group-hover:text-amber-300 transition-colors shadow-sm">
            <Beer className="w-5 h-5 fill-current" />
          </div>
          <span className="font-extrabold text-lg tracking-tight">
            Maryland <span className="text-amber-700 dark:text-amber-400">Beer Atlas</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-2">
          <nav className="flex items-center space-x-1" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-amber-500',
                    active
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-b-2 border-amber-500 rounded-b-none'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-emerald-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className={cn(active ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400 group-hover:text-emerald-800')}>{link.icon}</span>
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openTripDrawer}
            title={trailLabel}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-extrabold text-amber-800 transition-colors hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-950/40"
          >
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            My Trail{' '}
            <span
              aria-hidden="true"
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-extrabold text-zinc-950"
            >
              {trip.length}
            </span>
            <span className="sr-only">
              {' '}
              {trip.length} {stopLabel} saved — open trail planner
            </span>
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden p-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-xl transition-all duration-200 focus-visible:outline-2 focus-visible:outline-amber-500 cursor-pointer"
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <div
        id="mobile-navigation"
        className={cn(
          'md:hidden border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-4 space-y-1 overflow-hidden transition-all duration-300 ease-in-out',
          isOpen ? 'max-h-[420px] opacity-100 border-t' : 'max-h-0 opacity-0 pointer-events-none'
        )}
      >
        <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={cn(
                  'flex items-center space-x-3 px-4 py-3 rounded-xl text-base font-bold transition-all',
                  active
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50'
                )}
                aria-current={active ? 'page' : undefined}
              >
                <span className={active ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}>{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              openTripDrawer();
            }}
            title={trailLabel}
            className="flex w-full items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-4 py-3 text-base font-bold text-amber-800 dark:text-amber-300"
          >
            <span className="flex items-center gap-3">
              <Route className="h-4 w-4" aria-hidden="true" />
              My Trail{' '}
              <span className="sr-only">
                {' '}
                {trip.length} {stopLabel} saved — open trail planner
              </span>
            </span>
            <span
              aria-hidden="true"
              className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-extrabold text-zinc-950"
            >
              {trip.length}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}

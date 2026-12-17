import type { Metadata } from 'next';
import Link from 'next/link';
import { Beer, Compass, MapPin, WifiOff } from 'lucide-react';
import { PageContainer } from '@/components/layout/page-container';

export const metadata: Metadata = {
  title: 'Offline | Maryland Beer Atlas',
  description:
    'Maryland Beer Atlas works without a signal. Reconnect to load fresh brewery hours, addresses, and trail maps.',
  robots: {
    index: false,
    follow: false,
  },
};

const OFFLINE_LINKS = [
  {
    href: '/trails',
    title: 'Beer Trails',
    description: 'Saved itinerary stops and trail details',
    icon: Compass,
  },
  {
    href: '/breweries',
    title: 'Breweries',
    description: 'Saved taproom hours and addresses',
    icon: Beer,
  },
  {
    href: '/map',
    title: 'Interactive Map',
    description: 'Recently viewed map areas',
    icon: MapPin,
  },
];

export default function OfflinePage() {
  return (
    <div className="flex min-h-[75vh] flex-col justify-center bg-zinc-50 py-20 dark:bg-zinc-900">
      <PageContainer size="default" className="flex max-w-2xl flex-col items-center text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-500/20 bg-amber-500/10 text-amber-600 shadow-sm dark:text-amber-400">
          <WifiOff className="h-10 w-10" aria-hidden="true" />
        </div>

        <span className="mb-3 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
          Offline mode
        </span>

        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 md:text-4xl dark:text-zinc-50">
          You are off the grid
        </h1>

        <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-600 md:text-base dark:text-zinc-400">
          The page you requested has not been saved yet. Brewery and trail pages you
          visited or saved for offline use are still available below.
        </p>

        <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
          {OFFLINE_LINKS.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-left transition-all hover:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <span className="shrink-0 rounded-xl bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {title}
                </span>
                <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                  {description}
                </span>
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-8 text-xs text-zinc-500 dark:text-zinc-400">
          Reconnect to load fresh operating hours, addresses, and trail maps.
        </p>
      </PageContainer>
    </div>
  );
}

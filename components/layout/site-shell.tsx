import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { SiteAnalytics } from '@/components/analytics/site-analytics';
import { UmamiEvents } from '@/components/analytics/umami-events';
import { OfflineIndicator } from '@/components/pwa/offline-indicator';
import { ServiceWorkerRegistration } from '@/components/pwa/service-worker-registration';
import { TripDrawer } from '@/components/trip/trip-drawer';

/**
 * Chrome shared by every public page, including the Studio at `/studio`.
 */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-zinc-900 focus:shadow-lg focus:outline-2 focus:outline-amber-600 dark:focus:bg-zinc-900 dark:focus:text-zinc-50"
      >
        Skip to main content
      </a>
      <Header />
      <OfflineIndicator />
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col w-full focus:outline-none">
        {children}
      </main>
      <Footer />
      <SiteAnalytics enabled={process.env.VERCEL === '1'} />
      <UmamiEvents
        websiteId={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
        scriptUrl={process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL}
      />
      <ServiceWorkerRegistration />
      <TripDrawer />
    </>
  );
}

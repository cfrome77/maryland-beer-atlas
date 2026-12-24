import { SiteShell } from '@/components/layout/site-shell';
import { NotFoundContent, notFoundMetadata } from '@/components/layout/not-found-content';

export const metadata = notFoundMetadata;

export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundContent />
    </SiteShell>
  );
}

import React from 'react';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/ui/page-header';
import { LEGAL_LAST_UPDATED } from '@/lib/constants/legal';

interface LegalPageLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  showLastUpdated?: boolean;
}

export function LegalPageLayout({
  title,
  description,
  children,
  showLastUpdated = true,
}: LegalPageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-900">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: title }]}
      />
      <PageContainer size="narrow">
        <article className="space-y-8 rounded-2xl border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-600 shadow-sm md:p-10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          {showLastUpdated && (
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
              Last updated: {LEGAL_LAST_UPDATED}
            </p>
          )}
          {children}
        </article>
      </PageContainer>
    </div>
  );
}

interface LegalSectionProps {
  title: string;
  children: React.ReactNode;
}

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

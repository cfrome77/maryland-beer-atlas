import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ReportService } from '../report.service';
import { InMemoryBreweryReportRepository } from '../../repositories/memory/breweryReport';
import { BreweryReport } from '../../types';

const report: BreweryReport = {
  breweryId: 'flying-dog',
  brewerySlug: 'flying-dog-brewery',
  breweryName: 'Flying Dog Brewery',
  reportType: 'other',
  details: 'The patio is now open year-round.',
};

describe('ReportService', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('persists reports through the injected repository with new status and timestamp', async () => {
    const repository = new InMemoryBreweryReportRepository();
    const service = new ReportService(repository);

    const stored = await service.submit(report);
    const all = await repository.getAll();

    expect(all).toHaveLength(1);
    expect(stored.status).toBe('new');
    expect(stored.submittedAt).toBeDefined();
    expect(all[0].details).toBe(report.details);
  });

  it('uses the in-memory store only when mock data is enabled', () => {
    process.env.USE_MOCK_DATA = 'true';
    const service = new ReportService();

    expect(service.reports).toBeInstanceOf(InMemoryBreweryReportRepository);
  });
});

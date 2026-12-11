import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SanityBreweryReportRepository } from '../breweryReport';
import { BreweryReport } from '../../../types';

const report: BreweryReport = {
  breweryId: 'flying-dog',
  brewerySlug: 'flying-dog-brewery',
  breweryName: 'Flying Dog Brewery',
  reportType: 'hours_change',
  details: 'Sunday hours changed to 12 PM - 7 PM.',
  reporterName: 'Hop Fan',
  reporterEmail: 'hop@example.com',
  selectedAmenities: ['Dog Friendly'],
};

describe('SanityBreweryReportRepository', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'test-sanity-project';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('writes a breweryReport document with new moderation status', async () => {
    const create = vi.fn().mockResolvedValue({ _id: 'breweryReport-123' });
    const repository = new SanityBreweryReportRepository(() => ({ create }));

    const stored = await repository.create(report, {
      submittedAt: '2026-12-11T20:00:00.000Z',
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        _type: 'breweryReport',
        breweryId: 'flying-dog',
        brewerySlug: 'flying-dog-brewery',
        breweryName: 'Flying Dog Brewery',
        reportType: 'hours_change',
        details: 'Sunday hours changed to 12 PM - 7 PM.',
        selectedAmenities: ['Dog Friendly'],
        reporterName: 'Hop Fan',
        reporterEmail: 'hop@example.com',
        status: 'new',
        submittedAt: '2026-12-11T20:00:00.000Z',
      })
    );
    expect(stored.id).toBe('breweryReport-123');
    expect(stored.status).toBe('new');
    expect(stored.submittedAt).toBe('2026-12-11T20:00:00.000Z');
  });

  it('surfaces a configuration error when no Sanity write client is available', async () => {
    delete process.env.SANITY_API_WRITE_TOKEN;
    delete process.env.SANITY_API_TOKEN;
    const repository = new SanityBreweryReportRepository();

    await expect(repository.create(report)).rejects.toThrow(/SANITY_API_WRITE_TOKEN/);
  });
});

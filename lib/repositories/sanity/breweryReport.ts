import { BreweryReport, StoredBreweryReport } from '../../types';
import { getSanityWriteClient } from '../../sanity/client';
import { BreweryReportSubmissionMetadata, IBreweryReportRepository } from '../interfaces';

interface ReportWriter {
  create(document: Record<string, unknown>): Promise<{ _id: string }>;
}

export type ReportWriterFactory = () => ReportWriter;

/**
 * Persists community corrections as `breweryReport` documents so they appear in
 * the Studio moderation queue and survive deployments.
 */
export class SanityBreweryReportRepository implements IBreweryReportRepository {
  constructor(private getWriter?: ReportWriterFactory) {}

  async create(
    report: BreweryReport,
    metadata: BreweryReportSubmissionMetadata = {}
  ): Promise<StoredBreweryReport> {
    const writer = this.getWriter
      ? this.getWriter()
      : (getSanityWriteClient() as unknown as ReportWriter);
    const submittedAt = metadata.submittedAt || new Date().toISOString();
    const document = await writer.create({
      _type: 'breweryReport',
      breweryId: report.breweryId,
      brewerySlug: report.brewerySlug,
      breweryName: report.breweryName,
      reportType: report.reportType,
      details: report.details,
      selectedAmenities: report.selectedAmenities || [],
      reporterName: report.reporterName || undefined,
      reporterEmail: report.reporterEmail || undefined,
      status: 'new',
      submittedAt,
    });

    return {
      ...report,
      id: document._id,
      status: 'new',
      submittedAt,
    };
  }
}

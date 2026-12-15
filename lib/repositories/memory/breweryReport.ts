import { BreweryReport, StoredBreweryReport } from '../../types';
import { BreweryReportSubmissionMetadata, IBreweryReportRepository } from '../interfaces';

/**
 * In-memory store used only when mock data is enabled (local development and
 * tests). Production submissions are written to Sanity instead.
 */
export class InMemoryBreweryReportRepository implements IBreweryReportRepository {
  private reports: StoredBreweryReport[] = [];
  private sequence = 0;

  async create(
    report: BreweryReport,
    metadata: BreweryReportSubmissionMetadata = {}
  ): Promise<StoredBreweryReport> {
    this.sequence += 1;
    const stored: StoredBreweryReport = {
      ...report,
      id: `report_${Date.now()}_${this.sequence}`,
      status: 'new',
      submittedAt: metadata.submittedAt || new Date().toISOString(),
    };
    this.reports.push(stored);
    return stored;
  }

  async getAll(): Promise<StoredBreweryReport[]> {
    return [...this.reports];
  }

  reset(): void {
    this.reports = [];
    this.sequence = 0;
  }
}

export const inMemoryBreweryReportRepository = new InMemoryBreweryReportRepository();

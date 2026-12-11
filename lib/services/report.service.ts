import { BreweryReport, StoredBreweryReport } from '../types';
import { IBreweryReportRepository } from '../repositories/interfaces';
import { SanityBreweryReportRepository } from '../repositories/sanity/breweryReport';
import { inMemoryBreweryReportRepository } from '../repositories/memory/breweryReport';

export class ReportService {
  constructor(private _reports?: IBreweryReportRepository) {}

  get reports(): IBreweryReportRepository {
    if (this._reports) return this._reports;
    if (process.env.USE_MOCK_DATA === 'true') {
      return inMemoryBreweryReportRepository;
    }
    return new SanityBreweryReportRepository();
  }

  async submit(report: BreweryReport): Promise<StoredBreweryReport> {
    return this.reports.create(report, { submittedAt: new Date().toISOString() });
  }
}

export const reportService = new ReportService();

export function resetMockReportStore(): void {
  inMemoryBreweryReportRepository.reset();
}

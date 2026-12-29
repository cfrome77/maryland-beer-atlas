import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isDashboardAuthorized, isReportAuthorized } from '../auth';

function basic(password: string, user = 'admin'): string {
  return `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`;
}

describe('analytics auth', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.ANALYTICS_DASHBOARD_PASSWORD = 'dashboard-secret';
    process.env.ANALYTICS_REPORT_TOKEN = 'report-secret';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('accepts the dashboard password from Basic auth or the key param', () => {
    expect(isDashboardAuthorized({ authorization: basic('dashboard-secret') })).toBe(true);
    expect(isDashboardAuthorized({ key: 'dashboard-secret' })).toBe(true);
    expect(isDashboardAuthorized({ authorization: basic('wrong') })).toBe(false);
    expect(isDashboardAuthorized({})).toBe(false);
  });

  it('closes the dashboard when no password is configured', () => {
    delete process.env.ANALYTICS_DASHBOARD_PASSWORD;
    expect(isDashboardAuthorized({ key: 'anything' })).toBe(false);
  });

  it('requires the exact report bearer token', () => {
    expect(isReportAuthorized('Bearer report-secret')).toBe(true);
    expect(isReportAuthorized('Bearer nope')).toBe(false);
    expect(isReportAuthorized(null)).toBe(false);
  });
});

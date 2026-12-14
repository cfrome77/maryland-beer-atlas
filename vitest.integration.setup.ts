import { vi } from 'vitest';

vi.mock('server-only', () => ({}));

const stagingProjectId = process.env.SANITY_STAGING_PROJECT_ID;
const stagingToken = process.env.SANITY_STAGING_API_TOKEN;

if (stagingProjectId && stagingToken) {
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = stagingProjectId;
  process.env.NEXT_PUBLIC_SANITY_DATASET = process.env.SANITY_STAGING_DATASET || 'staging';
  process.env.SANITY_API_READ_TOKEN = stagingToken;
  process.env.USE_MOCK_DATA = 'false';
}

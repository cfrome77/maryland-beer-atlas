const PLACEHOLDER_PROJECT_IDS = new Set([
  'placeholder_project_id',
  'placeholder-project-id',
  'your_project_id_here',
]);

export function isProductionEnvironment(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isMockDataEnabled(): boolean {
  return process.env.USE_MOCK_DATA === 'true';
}

export function getSanityProjectId(): string | null {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
  if (!projectId || PLACEHOLDER_PROJECT_IDS.has(projectId)) return null;
  return projectId;
}

export function getSanityDataset(): string {
  return (
    process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() ||
    (isProductionEnvironment() ? 'production' : 'development')
  );
}

export function getSanityApiVersion(): string {
  return process.env.NEXT_PUBLIC_SANITY_API_VERSION?.trim() || '2026-03-01';
}

export function isSanityConfigured(): boolean {
  return getSanityProjectId() !== null;
}

export interface ConfigValidationResult {
  valid: boolean;
  mode: 'mock' | 'sanity';
  errors: string[];
  warnings: string[];
}

/**
 * Production must either point at a real Sanity project or explicitly opt in to
 * mock data. Development and test environments may fall back to mock data so
 * contributors can work without credentials.
 */
export function validateConfig(): ConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const mock = isMockDataEnabled();
  const production = isProductionEnvironment();

  if (!mock && production && !isSanityConfigured()) {
    errors.push(
      'NEXT_PUBLIC_SANITY_PROJECT_ID must be set to a real Sanity project ID in production (or set USE_MOCK_DATA=true explicitly).'
    );
  }

  if (!mock && production && !process.env.NEXT_PUBLIC_SANITY_DATASET?.trim()) {
    warnings.push("NEXT_PUBLIC_SANITY_DATASET is not set; defaulting to 'production'.");
  }

  return {
    valid: errors.length === 0,
    mode: mock ? 'mock' : 'sanity',
    errors,
    warnings,
  };
}

export function assertProductionConfig(): void {
  const { valid, errors, warnings } = validateConfig();

  for (const warning of warnings) {
    console.warn(`[Config] ${warning}`);
  }

  if (!valid) {
    throw new Error(`[Config] Invalid production configuration:\n - ${errors.join('\n - ')}`);
  }
}

/**
 * Mock data is an intentional development/test convenience, or an explicit
 * production opt-in via USE_MOCK_DATA=true. It must never silently replace
 * Sanity in a production deployment.
 */
export function shouldAllowMockFallback(): boolean {
  // Audit tooling sets this so a failed Sanity request can never be reported as
  // a successful audit over bundled records.
  if (process.env.DISABLE_MOCK_FALLBACK === 'true') return false;
  return isMockDataEnabled() || !isProductionEnvironment();
}

export interface SanityConfigStatus {
  environment: string;
  production: boolean;
  mockData: boolean;
  sanityConfigured: boolean;
  projectId: string | null;
  dataset: string;
  apiVersion: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function getSanityConfigStatus(): SanityConfigStatus {
  const validation = validateConfig();

  return {
    environment: process.env.NODE_ENV || 'development',
    production: isProductionEnvironment(),
    mockData: isMockDataEnabled(),
    sanityConfigured: isSanityConfigured(),
    projectId: getSanityProjectId(),
    dataset: getSanityDataset(),
    apiVersion: getSanityApiVersion(),
    valid: validation.valid,
    errors: validation.errors,
    warnings: validation.warnings,
  };
}

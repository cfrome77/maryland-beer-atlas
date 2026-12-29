export type LaunchCheckLevel = 'error' | 'warning' | 'info';

export interface LaunchCheck {
  level: LaunchCheckLevel;
  key: string;
  message: string;
}

export interface LaunchEnvironmentResult {
  checks: LaunchCheck[];
  errors: LaunchCheck[];
  warnings: LaunchCheck[];
}

const PLACEHOLDER_VALUES = new Set([
  'changeme',
  'change-me',
  'demo',
  'example',
  'placeholder',
  'project-id',
  'projectid',
  'test',
  'todo',
  'your-project-id',
]);

function valueOf(env: Record<string, string | undefined>, key: string): string {
  return env[key]?.trim() ?? '';
}

function isPlaceholder(value: string): boolean {
  const normalized = value.toLowerCase();
  return PLACEHOLDER_VALUES.has(normalized) || normalized.startsWith('your-') || normalized.includes('example.com');
}

function checkSiteUrl(env: Record<string, string | undefined>, checks: LaunchCheck[]) {
  const raw = valueOf(env, 'NEXT_PUBLIC_SITE_URL');
  if (!raw) {
    checks.push({ level: 'error', key: 'NEXT_PUBLIC_SITE_URL', message: 'NEXT_PUBLIC_SITE_URL is required.' });
    return;
  }

  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') {
      checks.push({ level: 'error', key: 'NEXT_PUBLIC_SITE_URL', message: 'NEXT_PUBLIC_SITE_URL must use https in production.' });
    }
    if (url.pathname !== '/' || url.search || url.hash) {
      checks.push({
        level: 'error',
        key: 'NEXT_PUBLIC_SITE_URL',
        message: 'NEXT_PUBLIC_SITE_URL must be an origin with no path, query, or trailing slash.',
      });
    }
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname)) {
      checks.push({ level: 'error', key: 'NEXT_PUBLIC_SITE_URL', message: 'NEXT_PUBLIC_SITE_URL must be the public production domain.' });
    }
  } catch {
    checks.push({ level: 'error', key: 'NEXT_PUBLIC_SITE_URL', message: `NEXT_PUBLIC_SITE_URL is not a valid URL: ${raw}` });
  }
}

function checkRequiredValue(
  env: Record<string, string | undefined>,
  checks: LaunchCheck[],
  key: string,
  options: { minLength?: number; disallowed?: string[] } = {}
) {
  const value = valueOf(env, key);
  if (!value) {
    checks.push({ level: 'error', key, message: `${key} is required.` });
    return;
  }
  if (isPlaceholder(value)) {
    checks.push({ level: 'error', key, message: `${key} still contains a placeholder value.` });
    return;
  }
  if (options.minLength && value.length < options.minLength) {
    checks.push({ level: 'error', key, message: `${key} looks too short to be a real credential.` });
  }
  if (options.disallowed?.includes(value.toLowerCase())) {
    checks.push({ level: 'error', key, message: `${key} must not be ${value} in production.` });
  }
}

export function checkLaunchEnvironment(env: Record<string, string | undefined>): LaunchEnvironmentResult {
  const checks: LaunchCheck[] = [];

  checkSiteUrl(env, checks);
  checkRequiredValue(env, checks, 'NEXT_PUBLIC_SANITY_PROJECT_ID', { minLength: 6 });
  checkRequiredValue(env, checks, 'NEXT_PUBLIC_SANITY_DATASET', { disallowed: ['development', 'staging', 'test'] });
  checkRequiredValue(env, checks, 'SANITY_API_WRITE_TOKEN', { minLength: 20 });
  checkRequiredValue(env, checks, 'NEXT_PUBLIC_MAP_TILE_KEY', { minLength: 8 });

  if (valueOf(env, 'USE_MOCK_DATA').toLowerCase() === 'true') {
    if (valueOf(env, 'ALLOW_PRODUCTION_MOCK_DATA').toLowerCase() === 'true') {
      checks.push({
        level: 'warning',
        key: 'USE_MOCK_DATA',
        message: 'USE_MOCK_DATA and ALLOW_PRODUCTION_MOCK_DATA are both enabled; this deployment will serve bundled data.',
      });
    } else {
      checks.push({
        level: 'error',
        key: 'USE_MOCK_DATA',
        message: 'USE_MOCK_DATA=true is rejected in production unless ALLOW_PRODUCTION_MOCK_DATA=true.',
      });
    }
  }

  if (!valueOf(env, 'SANITY_REVALIDATE_SECRET')) {
    checks.push({
      level: 'warning',
      key: 'SANITY_REVALIDATE_SECRET',
      message: 'SANITY_REVALIDATE_SECRET is unset; the Sanity revalidation webhook will return 503.',
    });
  } else if (valueOf(env, 'SANITY_REVALIDATE_SECRET').length < 16) {
    checks.push({
      level: 'warning',
      key: 'SANITY_REVALIDATE_SECRET',
      message: 'SANITY_REVALIDATE_SECRET should be at least 16 characters.',
    });
  }

  if (!valueOf(env, 'NEXT_PUBLIC_SENTRY_DSN') && !valueOf(env, 'SENTRY_DSN')) {
    checks.push({
      level: 'warning',
      key: 'NEXT_PUBLIC_SENTRY_DSN',
      message: 'No Sentry DSN is configured; production errors will not be reported to Sentry.',
    });
  }

  if (valueOf(env, 'NEXT_PUBLIC_ANALYTICS_ENABLED') !== 'true') {
    checks.push({
      level: 'info',
      key: 'NEXT_PUBLIC_ANALYTICS_ENABLED',
      message: 'NEXT_PUBLIC_ANALYTICS_ENABLED is not "true"; visitor analytics are disabled.',
    });
  } else if (!valueOf(env, 'SANITY_API_WRITE_TOKEN')) {
    checks.push({
      level: 'warning',
      key: 'SANITY_API_WRITE_TOKEN',
      message: 'Analytics is enabled but SANITY_API_WRITE_TOKEN is unset; pageviews cannot be stored.',
    });
  }

  if (!valueOf(env, 'ANALYTICS_DASHBOARD_PASSWORD')) {
    checks.push({
      level: 'info',
      key: 'ANALYTICS_DASHBOARD_PASSWORD',
      message: 'ANALYTICS_DASHBOARD_PASSWORD is unset; /admin/analytics stays closed.',
    });
  }

  const upstashUrl = valueOf(env, 'UPSTASH_REDIS_REST_URL');
  const upstashToken = valueOf(env, 'UPSTASH_REDIS_REST_TOKEN');
  if (Boolean(upstashUrl) !== Boolean(upstashToken)) {
    checks.push({
      level: 'warning',
      key: 'UPSTASH_REDIS_REST_URL',
      message: 'Set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or neither; the limiter will stay in-memory.',
    });
  }

  const errors = checks.filter((check) => check.level === 'error');
  const warnings = checks.filter((check) => check.level === 'warning');
  return { checks, errors, warnings };
}

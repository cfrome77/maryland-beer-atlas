import * as Sentry from '@sentry/nextjs';

export interface ErrorContext {
  route?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

export function normalizeError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(typeof error === 'string' ? error : 'Unknown error');
}

export function captureException(error: unknown, context: ErrorContext = {}): Error {
  const normalized = normalizeError(error);

  console.error(`[monitoring] ${context.route ?? 'application'} error:`, normalized);

  Sentry.captureException(normalized, {
    tags: {
      ...context.tags,
      ...(context.route ? { route: context.route } : {}),
    },
    extra: context.extra,
  });

  return normalized;
}

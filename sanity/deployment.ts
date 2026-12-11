import { dataset, projectId, apiVersion } from './env';
import { SITE_URL } from '../lib/seo/brand';

function siteOrigins(url: string): string[] {
  const { protocol, hostname } = new URL(url);
  const bareHostname = hostname.replace(/^www\./, '');
  return [`${protocol}//${bareHostname}`, `${protocol}//www.${bareHostname}`];
}

/**
 * Expected CORS origins required for Sanity Studio and client API requests
 * in local development and production environments.
 */
export const ALLOWED_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  ...siteOrigins(SITE_URL),
];

/**
 * Validates production studio deployment configuration and CORS origins settings.
 */
export function validateStudioDeploymentConfig() {
  const isProjectIdConfigured = projectId !== 'placeholder-project-id';

  return {
    projectId,
    dataset,
    apiVersion,
    isProjectIdConfigured,
    allowedOrigins: ALLOWED_CORS_ORIGINS,
    studioBasePath: '/studio',
  };
}

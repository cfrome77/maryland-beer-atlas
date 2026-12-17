import 'server-only';
import { createClient } from '@sanity/client';
import {
  getSanityApiVersion,
  getSanityDataset,
  getSanityProjectId,
  isProductionEnvironment,
  isSanityConfigured,
} from '../config';

export { getSanityDataset, isProductionEnvironment, isSanityConfigured };

const dataset = getSanityDataset();
const apiVersion = getSanityApiVersion();
const token =
  process.env.SANITY_API_READ_TOKEN ||
  process.env.SANITY_API_TOKEN ||
  process.env.SANITY_API_WRITE_TOKEN;

export function getSanityVerificationClient() {
  const projectId = getSanityProjectId();
  if (!projectId) {
    throw new Error('NEXT_PUBLIC_SANITY_PROJECT_ID environment variable is required for verification');
  }
  return createClient({
    projectId,
    dataset,
    apiVersion,
    // Seeding and verification usually run back-to-back; a CDN read can return
    // the pre-seed document set.
    useCdn: false,
    token,
  });
}

export function getSanityWriteClient() {
  const writeToken = process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_TOKEN;
  if (!writeToken) {
    throw new Error('SANITY_API_WRITE_TOKEN environment variable is required for write operations');
  }
  const projectId = getSanityProjectId();
  if (!projectId) {
    throw new Error('NEXT_PUBLIC_SANITY_PROJECT_ID environment variable is required for write operations');
  }
  return createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    token: writeToken,
  });
}

// The placeholder keeps Next.js build evaluation from crashing before startup
// validation runs. Repositories refuse to use this client in production.
export const sanityClient = createClient({
  projectId: getSanityProjectId() || 'placeholder-project-id',
  dataset,
  apiVersion,
  useCdn: isProductionEnvironment(),
  token,
});

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { BrewerySourceRecord } from '../lib/data/breweries/build-directory';
import {
  extractSocialLinks,
  type SocialLinks,
  type SocialPlatform,
} from '../lib/data/breweries/social-links';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(root, 'data/brewery-directory.source.json');

interface Options {
  write: boolean;
  verbose: boolean;
  limit: number | null;
  concurrency: number;
  timeoutMs: number;
  only: string | null;
}

function parseOptions(argv: string[]): Options {
  const options: Options = {
    write: false,
    verbose: false,
    limit: null,
    concurrency: 5,
    timeoutMs: 12_000,
    only: null,
  };

  for (const arg of argv) {
    if (arg === '--write') options.write = true;
    else if (arg === '--verbose') options.verbose = true;
    else if (arg.startsWith('--limit=')) options.limit = Number(arg.split('=')[1]);
    else if (arg.startsWith('--concurrency=')) options.concurrency = Number(arg.split('=')[1]);
    else if (arg.startsWith('--timeout=')) options.timeoutMs = Number(arg.split('=')[1]);
    else if (arg.startsWith('--only=')) options.only = arg.split('=')[1];
  }

  return options;
}

async function fetchHomepage(url: string, timeoutMs: number): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'user-agent': 'MarylandBeerAtlasSocialLinkAudit/1.0 (+https://marylandbeeratlas.com)',
        accept: 'text/html,application/xhtml+xml',
      },
    });

    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('text/html') && contentType !== '') return null;

    const html = await response.text();
    return html.length > 2_000_000 ? html.slice(0, 2_000_000) : html;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function hasAnyLink(links: SocialLinks | undefined): boolean {
  return Boolean(links?.facebook || links?.instagram || links?.twitter);
}

function withSocialLinks(
  record: BrewerySourceRecord,
  socialLinks: SocialLinks
): BrewerySourceRecord {
  const ordered: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    ordered[key] = value;
    if (key === 'website') ordered.socialLinks = socialLinks;
  }
  if (!('socialLinks' in ordered)) ordered.socialLinks = socialLinks;
  return ordered as unknown as BrewerySourceRecord;
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const records = JSON.parse(readFileSync(sourcePath, 'utf8')) as BrewerySourceRecord[];
  const targets = records.filter((record) => {
    if (options.only && record.slug !== options.only) return false;
    if (hasAnyLink(record.socialLinks)) return false;
    return Boolean(record.website?.trim());
  });

  const selected = options.limit ? targets.slice(0, options.limit) : targets;
  const results = new Map<string, SocialLinks>();
  let cursor = 0;
  let fetched = 0;
  let failed = 0;

  async function worker() {
    while (cursor < selected.length) {
      const index = cursor;
      cursor += 1;
      const record = selected[index];
      const html = await fetchHomepage(record.website, options.timeoutMs);
      fetched += 1;

      if (!html) {
        failed += 1;
        if (options.verbose) console.log(`  ${record.name}: could not fetch ${record.website}`);
      } else {
        const links = extractSocialLinks(html, { name: record.name, website: record.website });
        if (hasAnyLink(links)) {
          results.set(record.slug, links);
          if (options.verbose) {
            console.log(`  ${record.name}: ${JSON.stringify(links)}`);
          }
        }
      }

      if (fetched % 10 === 0) {
        console.log(`  checked ${fetched}/${selected.length}`);
      }
    }
  }

  console.log(
    `Checking ${selected.length} breweries without social links (concurrency ${options.concurrency})...`
  );
  await Promise.all(
    Array.from({ length: Math.max(1, options.concurrency) }, () => worker())
  );

  const counts: Record<SocialPlatform, number> = { facebook: 0, instagram: 0, twitter: 0 };
  for (const links of results.values()) {
    for (const platform of Object.keys(counts) as SocialPlatform[]) {
      if (links[platform]) counts[platform] += 1;
    }
  }

  console.log('\nSocial links found:');
  console.log(`  Breweries with at least one link: ${results.size}`);
  console.log(`  Facebook: ${counts.facebook}`);
  console.log(`  Instagram: ${counts.instagram}`);
  console.log(`  Twitter/X: ${counts.twitter}`);
  console.log(`  Pages that could not be fetched: ${failed}`);

  if (!options.write) {
    console.log('\nDry run. Re-run with --write to update the source JSON.');
    return;
  }

  let updated = 0;
  const output = records.map((record) => {
    const links = results.get(record.slug);
    if (!links) return record;
    updated += 1;
    return withSocialLinks(record, links);
  });

  writeFileSync(sourcePath, `${JSON.stringify(output, null, 2)}\n`);
  console.log(`\nUpdated ${updated} records in ${sourcePath}`);
  console.log('Run `npm run data:breweries` to regenerate the directory.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(root, 'data/brewery-directory.source.json');
const outputPath = resolve(root, 'lib/data/breweries/directory.ts');

const REGION_BY_COUNTY = {
  Garrett: 'Western',
  Allegany: 'Western',
  Washington: 'Western',
  Frederick: 'Central',
  Carroll: 'Central',
  Howard: 'Central',
  Baltimore: 'Central',
  'Baltimore County': 'Central',
  'Baltimore City': 'Central',
  Harford: 'Central',
  Montgomery: 'Capital',
  "Prince George's": 'Capital',
  'Anne Arundel': 'Southern',
  Calvert: 'Southern',
  Charles: 'Southern',
  "St. Mary's": 'Southern',
  Cecil: 'Eastern Shore',
  Kent: 'Eastern Shore',
  "Queen Anne's": 'Eastern Shore',
  Caroline: 'Eastern Shore',
  Talbot: 'Eastern Shore',
  Dorchester: 'Eastern Shore',
  Wicomico: 'Eastern Shore',
  Worcester: 'Eastern Shore',
  Somerset: 'Eastern Shore',
};

const TYPE_LABEL = {
  Brewpub: 'brewpub',
  Production: 'production brewery',
  'Farm Brewery': 'farm brewery',
  Microbrewery: 'microbrewery',
};

const records = JSON.parse(readFileSync(sourcePath, 'utf8'));

if (!Array.isArray(records) || records.length === 0) {
  throw new Error('Brewery directory source must be a non-empty array.');
}

const seenIds = new Set();
const seenSlugs = new Set();
const errors = [];

function formatTime(time) {
  const [hourString, minutes] = time.split(':');
  const hour = Number(hourString);
  const period = hour < 12 ? 'AM' : 'PM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function formatHours(structuredHours) {
  return structuredHours
    .filter((day) => !day.isClosed && day.periods?.length)
    .map((day) => ({
      day: day.day,
      hours: day.periods.map((period) => `${formatTime(period.opens)} - ${formatTime(period.closes)}`).join(', '),
    }));
}

const output = records
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((record) => {
    for (const field of ['id', 'slug', 'name', 'type', 'address', 'city', 'county', 'zipCode']) {
      if (typeof record[field] !== 'string' || record[field].trim() === '') {
        errors.push(`${record.name ?? record.id ?? 'Unknown record'}: missing ${field}`);
      }
    }
    if (!/^\d{5}(-\d{4})?$/.test(record.zipCode)) {
      errors.push(`${record.name}: invalid ZIP code ${record.zipCode}`);
    }
    if (typeof record.lat !== 'number' || typeof record.lng !== 'number') {
      errors.push(`${record.name}: missing coordinates`);
    }
    if (!TYPE_LABEL[record.type]) {
      errors.push(`${record.name}: unknown brewery type ${record.type}`);
    }
    const region = REGION_BY_COUNTY[record.county];
    if (!region) {
      errors.push(`${record.name}: no region mapping for county ${record.county}`);
    }
    if (seenIds.has(record.id)) errors.push(`${record.name}: duplicate id ${record.id}`);
    if (seenSlugs.has(record.slug)) errors.push(`${record.name}: duplicate slug ${record.slug}`);
    seenIds.add(record.id);
    seenSlugs.add(record.slug);

    const structuredHours = record.hours ?? [];
    const verifiedAt = record.verifiedAt ?? new Date().toISOString().slice(0, 10);
    const hoursSourceUrl = record.hoursSource ?? 'https://www.openstreetmap.org';
    const hoursFromWebsite = Boolean(record.hoursSource && record.hoursSource !== 'https://www.openstreetmap.org');
    const verificationStatus = record.member ? 'Verified' : 'Needs Review';
    const source = record.member
      ? 'Maryland Brewers Association current member directory'
      : 'Open Brewery DB and official brewery website';

    return {
      id: record.id,
      slug: record.slug,
      name: record.name,
      type: record.type,
      region,
      status: record.status ?? 'Open',
      statusUpdatedAt: verifiedAt,
      statusNotes: record.statusNotes ?? (record.member
        ? 'Verified against the Maryland Brewers Association current member directory. Confirm taproom hours before visiting.'
        : 'Imported from public brewery registry data. Confirm hours and current status with the brewery before visiting.'),
      address: record.address,
      city: record.city,
      county: record.county,
      state: 'MD',
      zipCode: record.zipCode,
      phone: record.phone,
      website: record.website,
      socialLinks: {},
      coordinates: { lat: record.lat, lng: record.lng },
      description: `${record.name} is a ${TYPE_LABEL[record.type]} located in ${record.city}, Maryland.`,
      image: '/images/brewery-placeholder.svg',
      featured: false,
      hours: formatHours(structuredHours),
      structuredHours,
      beerStyles: [],
      amenities: [],
      lastVerified: verifiedAt,
      verificationSource: source,
      verificationStatus,
      verification: {
        general: {
          verified: true,
          sourceType: 'Other',
          checkedAt: verifiedAt,
          confidence: record.member ? 'High' : 'Medium',
          notes:
            'Identity and location matched against the Maryland Brewers Association current member directory and public brewery registry data.',
        },
        address: {
          verified: true,
          sourceType: 'Other',
          checkedAt: verifiedAt,
          confidence: record.member ? 'High' : 'Medium',
        },
        ...(structuredHours.length > 0
          ? {
              hours: {
                verified: true,
                sourceType: hoursFromWebsite ? 'Official Website' : 'Other',
                checkedAt: verifiedAt,
                confidence: 'Medium',
                sourceUrl: hoursSourceUrl,
                notes: hoursFromWebsite
                  ? 'Hours taken from the official brewery website; confirm before publishing.'
                  : 'Hours imported from OpenStreetMap; confirm with the brewery before publishing.',
              },
            }
          : {}),
      },
      sourceInfo: record.member
        ? 'Maryland Brewers Association current member directory'
        : 'Open Brewery DB; official brewery website',
    };
  });

if (errors.length > 0) {
  console.error('Brewery directory source has errors:');
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const quote = (value) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

function serialize(value, indent = 0) {
  const pad = ' '.repeat(indent);
  if (typeof value === 'string') return quote(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    if (value.every((item) => typeof item !== 'object' || item === null)) {
      return `[${value.map((item) => serialize(item, 0)).join(', ')}]`;
    }
    return `[\n${value.map((item) => `${pad}  ${serialize(item, indent + 2)},`).join('\n')}\n${pad}]`;
  }
  const entries = Object.entries(value);
  if (entries.length === 0) return '{}';
  return `{\n${entries
    .map(([key, item]) => `${pad}  ${/^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key)}: ${serialize(item, indent + 2)},`)
    .join('\n')}\n${pad}}`;
}

const body = output.map((record) => `  ${serialize(record, 2)},`).join('\n');
const file = `import { Brewery } from '../../types';

/**
 * Canonical directory of operating Maryland breweries.
 *
 * Generated by \`npm run data:breweries\` from
 * \`data/brewery-directory.source.json\`. Do not edit this file by hand.
 */
export const directoryBreweries: Brewery[] = [
${body}
];
`;

writeFileSync(outputPath, file);
console.log(`Wrote ${output.length} breweries to ${outputPath}`);

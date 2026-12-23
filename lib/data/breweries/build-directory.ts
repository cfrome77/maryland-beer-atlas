import type {
  BeerStyle,
  Brewery,
  BreweryAmenity,
  BreweryOperatingStatus,
  BreweryType,
  DailyHours,
  VerificationConfidence,
  VerificationSourceType,
  VerificationStatus,
} from '../../types';
import { BEER_STYLES } from '../../constants/beer-styles';
import { BREWERY_AMENITIES } from '../../constants/amenities';

const REGION_BY_COUNTY: Record<string, string> = {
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

const TYPE_LABEL: Record<BreweryType, string> = {
  Brewpub: 'brewpub',
  Production: 'production brewery',
  'Farm Brewery': 'farm brewery',
  Microbrewery: 'microbrewery',
};

const OPERATING_STATUSES: BreweryOperatingStatus[] = [
  'Open',
  'Temporarily closed',
  'Permanently closed',
  'Seasonal',
  'Opening soon',
  'Relocating',
  'Closed',
  'Contract-only',
];

const VERIFICATION_STATUSES: VerificationStatus[] = [
  'Verified',
  'Needs Review',
  'Community Submitted',
];

const VERIFICATION_SOURCE_TYPES: VerificationSourceType[] = [
  'Official Website',
  'Social Media',
  'Direct Communication',
  'Community Report',
  'Other',
];

const VERIFICATION_CONFIDENCES: VerificationConfidence[] = ['Low', 'Medium', 'High'];

const KNOWN_AMENITIES = new Set<string>(BREWERY_AMENITIES);
const KNOWN_BEER_STYLES = new Set<string>(BEER_STYLES);

const SOCIAL_LINK_HOSTS = {
  facebook: new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com']),
  instagram: new Set(['instagram.com', 'www.instagram.com']),
  twitter: new Set(['twitter.com', 'www.twitter.com', 'x.com', 'www.x.com']),
} as const;

const MAB_SOURCE = 'Maryland Brewers Association current member directory';
const IMPORTED_SOURCE = 'Open Brewery DB and official brewery website';
export const PLACEHOLDER_IMAGE = '/images/brewery-placeholder.svg';

/**
 * Licenses that allow the atlas to republish a brewery photo with credit.
 * Share-alike licenses are allowed as long as the credit and license link travel with the image.
 */
export const EDITORIAL_IMAGE_LICENSES = [
  'CC0',
  'CC BY 2.0',
  'CC BY 3.0',
  'CC BY 4.0',
  'CC BY-SA 2.0',
  'CC BY-SA 3.0',
  'CC BY-SA 4.0',
  'Public domain',
] as const;

export type EditorialImageLicense = (typeof EDITORIAL_IMAGE_LICENSES)[number];

export interface BrewerySourceRecord {
  id: string;
  slug: string;
  name: string;
  type: BreweryType;
  address: string;
  city: string;
  county: string;
  zipCode: string;
  phone: string;
  website: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
  };
  lat: number;
  lng: number;
  member: boolean;
  hours?: DailyHours[];
  hoursSource?: string;
  amenities?: BreweryAmenity[];
  beerStyles?: BeerStyle[];
  verifiedAt?: string;
  status?: BreweryOperatingStatus;
  statusUpdatedAt?: string;
  statusNotes?: string;
  verificationStatus?: VerificationStatus;
  verificationNotes?: string;
  verificationSource?: string;
  verificationSourceType?: VerificationSourceType;
  verificationSourceUrl?: string;
  verificationConfidence?: VerificationConfidence;
  description?: string;
  image?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageLicense?: EditorialImageLicense;
  imageLicenseUrl?: string;
  imageSourceUrl?: string;
  imageIsRepresentative?: boolean;
}

function isEditorialImage(image: string | undefined): image is string {
  return typeof image === 'string' && image.trim() !== '' && image.trim() !== PLACEHOLDER_IMAGE;
}

function countSentences(text: string): number {
  return (text.match(/[.!?](?:\s|$)/g) ?? []).length;
}

export function resolveVerificationStatus(record: BrewerySourceRecord): VerificationStatus {
  return record.verificationStatus ?? (record.member ? 'Verified' : 'Needs Review');
}

export function validateBrewerySourceRecords(records: unknown): string[] {
  if (!Array.isArray(records) || records.length === 0) {
    return ['Brewery directory source must be a non-empty array.'];
  }

  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenDescriptions = new Set<string>();
  const seenImages = new Set<string>();

  for (const record of records as BrewerySourceRecord[]) {
    const label = record?.name?.trim() || record?.id || 'Unknown record';

    for (const field of ['id', 'slug', 'name', 'type', 'address', 'city', 'county', 'zipCode'] as const) {
      if (typeof record?.[field] !== 'string' || record[field].trim() === '') {
        errors.push(`${label}: missing ${field}`);
      }
    }

    if (typeof record?.zipCode === 'string' && !/^\d{5}(-\d{4})?$/.test(record.zipCode)) {
      errors.push(`${label}: invalid ZIP code ${record.zipCode}`);
    }

    if (
      typeof record?.lat !== 'number' ||
      typeof record?.lng !== 'number' ||
      !Number.isFinite(record.lat) ||
      !Number.isFinite(record.lng)
    ) {
      errors.push(`${label}: missing coordinates`);
    }

    if (record?.type && !TYPE_LABEL[record.type]) {
      errors.push(`${label}: unknown brewery type ${record.type}`);
    }

    if (record?.county && !REGION_BY_COUNTY[record.county]) {
      errors.push(`${label}: no region mapping for county ${record.county}`);
    }

    if (record?.status && !OPERATING_STATUSES.includes(record.status)) {
      errors.push(`${label}: unknown operating status ${record.status}`);
    }

    if (record?.verificationStatus && !VERIFICATION_STATUSES.includes(record.verificationStatus)) {
      errors.push(`${label}: unknown verification status ${record.verificationStatus}`);
    }

    if (record?.verificationSourceType && !VERIFICATION_SOURCE_TYPES.includes(record.verificationSourceType)) {
      errors.push(`${label}: unknown verification source type ${record.verificationSourceType}`);
    }

    if (record?.verificationConfidence && !VERIFICATION_CONFIDENCES.includes(record.verificationConfidence)) {
      errors.push(`${label}: unknown verification confidence ${record.verificationConfidence}`);
    }

    if (record?.amenities !== undefined) {
      if (!Array.isArray(record.amenities)) {
        errors.push(`${label}: amenities must be an array`);
      } else {
        for (const amenity of record.amenities) {
          if (!KNOWN_AMENITIES.has(amenity)) {
            errors.push(`${label}: unknown amenity ${amenity}`);
          }
        }
      }
    }

    if (record?.beerStyles !== undefined) {
      if (!Array.isArray(record.beerStyles)) {
        errors.push(`${label}: beerStyles must be an array`);
      } else {
        for (const style of record.beerStyles) {
          if (!KNOWN_BEER_STYLES.has(style)) {
            errors.push(`${label}: unknown beer style ${style}`);
          }
        }
      }
    }

    if (record?.socialLinks !== undefined) {
      for (const [platform, url] of Object.entries(record.socialLinks)) {
        if (!(platform in SOCIAL_LINK_HOSTS)) {
          errors.push(`${label}: unknown social platform ${platform}`);
          continue;
        }
        if (typeof url !== 'string' || url.trim() === '') {
          errors.push(`${label}: empty ${platform} social link`);
          continue;
        }
        try {
          const host = new URL(url).hostname.toLowerCase();
          if (!SOCIAL_LINK_HOSTS[platform as keyof typeof SOCIAL_LINK_HOSTS].has(host)) {
            errors.push(`${label}: ${platform} social link uses an unsupported host ${host}`);
          }
        } catch {
          errors.push(`${label}: invalid ${platform} social link ${url}`);
        }
      }
    }

    if (seenIds.has(record?.id)) errors.push(`${label}: duplicate id ${record.id}`);
    if (seenSlugs.has(record?.slug)) errors.push(`${label}: duplicate slug ${record.slug}`);
    seenIds.add(record?.id);
    seenSlugs.add(record?.slug);

    if (
      (record?.status === 'Permanently closed' || record?.status === 'Closed') &&
      (!record.statusNotes || record.statusNotes.trim() === '')
    ) {
      errors.push(`${label}: closed records require statusNotes`);
    }

    if (
      resolveVerificationStatus(record) === 'Needs Review' &&
      (!record.verificationNotes || record.verificationNotes.trim() === '')
    ) {
      errors.push(`${label}: Needs Review records require verificationNotes`);
    }

    if (
      !record.member &&
      resolveVerificationStatus(record) === 'Verified' &&
      (!record.verificationNotes || record.verificationNotes.trim() === '')
    ) {
      errors.push(`${label}: verified imported records require verificationNotes`);
    }

    const description = record.description?.trim() ?? '';
    const customImage = isEditorialImage(record.image);

    // Descriptions may ship before a licensed photo is available; the placeholder is intentional.
    if (customImage && !description) {
      errors.push(`${label}: editorial images require a description`);
    }

    if (description) {
      if (description.length < 140) {
        errors.push(`${label}: editorial description must be at least 140 characters`);
      }
      if (description.length > 700) {
        errors.push(`${label}: editorial description must be at most 700 characters`);
      }
      if (countSentences(description) < 2) {
        errors.push(`${label}: editorial description must contain at least two sentences`);
      }
      if (seenDescriptions.has(description)) {
        errors.push(`${label}: duplicate editorial description`);
      }
      seenDescriptions.add(description);
    }

    if (customImage) {
      if (!record.imageAlt || record.imageAlt.trim().length < 10) {
        errors.push(`${label}: editorial images require descriptive alt text`);
      }
      if (!record.imageCredit || record.imageCredit.trim() === '') {
        errors.push(`${label}: editorial images require a credit`);
      }
      if (
        !record.imageLicense ||
        !EDITORIAL_IMAGE_LICENSES.includes(record.imageLicense)
      ) {
        errors.push(`${label}: editorial images require a compatible license`);
      }
      if (!record.imageLicenseUrl || record.imageLicenseUrl.trim() === '') {
        errors.push(`${label}: editorial images require a license URL`);
      }
      if (!record.imageSourceUrl || record.imageSourceUrl.trim() === '') {
        errors.push(`${label}: editorial images require a source URL`);
      }
      if (seenImages.has(record.image!.trim())) {
        errors.push(`${label}: duplicate editorial image`);
      }
      seenImages.add(record.image!.trim());
    }
  }

  return errors;
}

function formatTime(time: string): string {
  const [hourString, minutes] = time.split(':');
  const hour = Number(hourString);
  const period = hour < 12 ? 'AM' : 'PM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function formatHours(structuredHours: DailyHours[]) {
  return structuredHours
    .filter((day) => !day.isClosed && day.periods?.length)
    .map((day) => ({
      day: day.day,
      hours: day.periods!.map((period) => `${formatTime(period.opens)} - ${formatTime(period.closes)}`).join(', '),
    }));
}

function defaultStatusNotes(record: BrewerySourceRecord, verificationStatus: VerificationStatus): string {
  if (record.member) {
    return 'Verified against the Maryland Brewers Association current member directory. Confirm taproom hours before visiting.';
  }
  if (verificationStatus === 'Verified') {
    return 'Identity and contact details confirmed against the official brewery website. Confirm taproom hours before visiting.';
  }
  return 'Imported from public brewery registry data. No current official confirmation; confirm hours and status with the brewery before visiting.';
}

function defaultVerificationNotes(record: BrewerySourceRecord, verificationStatus: VerificationStatus): string {
  if (record.member) {
    return 'Identity and location matched against the Maryland Brewers Association current member directory and public brewery registry data.';
  }
  if (verificationStatus === 'Verified') {
    return 'Identity, address, and contact details confirmed against the official brewery website.';
  }
  return 'Identity and location imported from public brewery registry data; current operating status has not been independently confirmed.';
}

export function buildDirectoryBreweries(records: BrewerySourceRecord[]): Brewery[] {
  return records
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((record) => {
      const structuredHours = record.hours ?? [];
      const verifiedAt = record.verifiedAt ?? new Date().toISOString().slice(0, 10);
      const verificationStatus = resolveVerificationStatus(record);
      const hoursSourceUrl = record.hoursSource ?? 'https://www.openstreetmap.org';
      const hoursFromWebsite = Boolean(record.hoursSource && record.hoursSource !== 'https://www.openstreetmap.org');
      const verificationSource =
        record.verificationSource ?? (record.member ? MAB_SOURCE : verificationStatus === 'Verified' ? 'Official brewery website' : IMPORTED_SOURCE);
      const confidence = record.verificationConfidence ?? (record.member ? 'High' : 'Medium');
      const sourceType =
        record.verificationSourceType ?? (record.member ? 'Other' : verificationStatus === 'Verified' ? 'Official Website' : 'Other');

      return {
        id: record.id,
        slug: record.slug,
        name: record.name,
        type: record.type,
        region: REGION_BY_COUNTY[record.county],
        status: record.status ?? 'Open',
        statusUpdatedAt: record.statusUpdatedAt ?? verifiedAt,
        statusNotes: record.statusNotes ?? defaultStatusNotes(record, verificationStatus),
        address: record.address,
        city: record.city,
        county: record.county,
        state: 'MD',
        zipCode: record.zipCode,
        phone: record.phone,
        website: record.website,
        socialLinks: record.socialLinks ?? {},
        coordinates: { lat: record.lat, lng: record.lng },
        description:
          record.description?.trim() ||
          `${record.name} is a ${TYPE_LABEL[record.type]} located in ${record.city}, Maryland.`,
        image: isEditorialImage(record.image) ? record.image!.trim() : PLACEHOLDER_IMAGE,
        ...(isEditorialImage(record.image)
          ? {
              imageAlt: record.imageAlt?.trim(),
              imageCredit: record.imageCredit?.trim(),
              imageLicense: record.imageLicense,
              imageLicenseUrl: record.imageLicenseUrl?.trim(),
              imageSourceUrl: record.imageSourceUrl?.trim(),
              imageIsRepresentative: record.imageIsRepresentative ?? true,
            }
          : {}),
        featured: false,
        hours: formatHours(structuredHours),
        structuredHours,
        beerStyles: record.beerStyles ?? [],
        amenities: record.amenities ?? [],
        lastVerified: verifiedAt,
        verificationSource,
        verificationStatus,
        verification: {
          general: {
            verified: verificationStatus === 'Verified',
            sourceType,
            checkedAt: verifiedAt,
            confidence,
            ...(record.verificationSourceUrl ? { sourceUrl: record.verificationSourceUrl } : {}),
            notes: record.verificationNotes ?? defaultVerificationNotes(record, verificationStatus),
          },
          address: {
            verified: true,
            sourceType,
            checkedAt: verifiedAt,
            confidence,
          },
          ...(structuredHours.length > 0
            ? {
                hours: {
                  verified: hoursFromWebsite,
                  sourceType: hoursFromWebsite ? 'Official Website' : 'Other',
                  checkedAt: verifiedAt,
                  confidence: 'Medium',
                  sourceUrl: hoursSourceUrl,
                  notes: hoursFromWebsite
                    ? 'Hours taken from the official brewery website; confirm before publishing.'
                    : 'Hours imported from OpenStreetMap; not independently verified. Confirm with the brewery before publishing.',
                },
              }
            : {}),
        },
        sourceInfo: verificationSource,
      } as Brewery;
    });
}

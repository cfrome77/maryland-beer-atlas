import { z } from 'zod';
import { getDataFreshnessInfo, DataFreshnessInfo } from '../utils/freshness';
import { BEER_STYLES } from '../constants/beer-styles';
import { BREWERY_AMENITIES } from '../constants/amenities';

/**
 * Maryland Beer Atlas - Zod Runtime Validation Layer
 *
 * Provides strict runtime validation for domain data at boundary entry points
 * (Sanity CMS, external APIs, mock repositories) based on production data quality standards.
 */

// ==========================================
// 1. Regex Formats & Boundary Constants
// ==========================================

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PHONE_REGEX = /^(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/;
export const ZIP_REGEX = /^\d{5}(-\d{4})?$/;
export const TIME_24H_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const URL_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

/**
 * Geographic bounding box for the State of Maryland (approximate bounds).
 */
export const MARYLAND_BOUNDS = {
  minLat: 37.8,
  maxLat: 39.75,
  minLng: -79.5,
  maxLng: -75.0,
};

/**
 * Checks if geographic coordinates fall within Maryland state boundaries.
 */
export function isWithinMarylandBounds(coords: { lat: number; lng: number }): boolean {
  if (typeof coords?.lat !== 'number' || typeof coords?.lng !== 'number') return false;
  return (
    coords.lat >= MARYLAND_BOUNDS.minLat &&
    coords.lat <= MARYLAND_BOUNDS.maxLat &&
    coords.lng >= MARYLAND_BOUNDS.minLng &&
    coords.lng <= MARYLAND_BOUNDS.maxLng
  );
}

// ==========================================
// 2. Primitive & Reusable Value Schemas
// ==========================================

export const slugSchema = z
  .string()
  .min(1, 'Brewery slug is required')
  .regex(SLUG_REGEX, 'Slug must be lower-case alphanumeric separated by single hyphens (e.g., "flying-dog-brewery")');

export const phoneSchema = z
  .string()
  .refine((val) => val === '' || PHONE_REGEX.test(val), {
    message: 'Phone must be a valid 10-digit US telephone number (e.g., 301-694-7899)',
  });

export const zipCodeSchema = z
  .string()
  .regex(ZIP_REGEX, 'ZIP code must be a 5-digit or 9-digit US ZIP code (e.g., 21703 or 21703-1234)');

export const urlSchema = z
  .string()
  .refine((val) => val === '' || URL_REGEX.test(val) || val.startsWith('/'), {
    message: 'Must be a valid HTTP or HTTPS URL or relative asset path (e.g., "https://www.example.com" or "/images/brewery-placeholder.svg")',
  });

export const dateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, 'Date must be formatted as YYYY-MM-DD');

export const marylandRegionSchema = z.enum([
  'Capital',
  'Central',
  'Eastern Shore',
  'Southern',
  'Western',
]);

export const breweryTypeSchema = z.enum([
  'Microbrewery',
  'Brewpub',
  'Production',
  'Farm Brewery',
]);

export const beerStyleSchema = z.enum(BEER_STYLES);

export const breweryAmenitySchema = z.enum(BREWERY_AMENITIES);

export const breweryOperatingStatusSchema = z.enum([
  'Open',
  'Temporarily closed',
  'Permanently closed',
  'Seasonal',
  'Opening soon',
  'Relocating',
  'Closed',
  'Contract-only',
]);

export const verificationSourceTypeSchema = z.enum([
  'Official Website',
  'Social Media',
  'Direct Communication',
  'Community Report',
  'Other',
]);

export const verificationConfidenceSchema = z.enum([
  'Low',
  'Medium',
  'High',
]);

export const verificationStatusSchema = z.enum([
  'Verified',
  'Needs Review',
  'Community Submitted',
]);

export const reportTypeSchema = z.enum([
  'hours_change',
  'closure_notice',
  'location_or_contact_update',
  'amenity_or_beer_update',
  'other',
]);

export const breweryReportStatusSchema = z.enum([
  'new',
  'triaged',
  'resolved',
]);

// ==========================================
// 3. Sub-object & Helper Schemas
// ==========================================

export const coordinatesSchema = z.object({
  lat: z.number({ message: 'Latitude is required' }).min(-90).max(90),
  lng: z.number({ message: 'Longitude is required' }).min(-180).max(180),
});

export const operatingHoursSchema = z.object({
  day: z.string().min(1, 'Day name is required'),
  hours: z.string().min(1, 'Hours specification is required'),
});

export const timePeriodSchema = z.object({
  opens: z.string().regex(TIME_24H_REGEX, 'Opening time must be in 24-hour HH:MM format (e.g. "11:00")'),
  closes: z.string().regex(TIME_24H_REGEX, 'Closing time must be in 24-hour HH:MM format (e.g. "22:00")'),
});

export const dailyHoursSchema = z.object({
  day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  isClosed: z.boolean(),
  periods: z.array(timePeriodSchema).nullish(),
});

export const holidayExceptionSchema = z.object({
  date: dateSchema,
  isClosed: z.boolean(),
  periods: z.array(timePeriodSchema).nullish(),
  notes: z.string().nullish(),
});

export const socialLinksSchema = z.object({
  facebook: urlSchema.nullish(),
  instagram: urlSchema.nullish(),
  twitter: urlSchema.nullish(),
});

export const fieldVerificationSchema = z.object({
  verified: z.boolean(),
  sourceType: verificationSourceTypeSchema,
  checkedAt: dateSchema,
  confidence: verificationConfidenceSchema,
  sourceUrl: urlSchema.nullish(),
  notes: z.string().nullish(),
});

export const breweryVerificationSchema = z.object({
  general: fieldVerificationSchema,
  hours: fieldVerificationSchema.nullish(),
  address: fieldVerificationSchema.nullish(),
  amenities: fieldVerificationSchema.nullish(),
});

// ==========================================
// 4. Domain Entity Schemas
// ==========================================

/**
 * Zod Schema for Canonical Brewery domain records with explicit validation rules.
 */
export const brewerySchema = z.object({
  // --- REQUIRED DOMAIN FIELDS ---
  id: z.string().min(1, 'Brewery ID is required'),
  slug: slugSchema,
  name: z.string().min(1, 'Brewery name is required'),
  type: breweryTypeSchema,
  region: marylandRegionSchema,
  status: breweryOperatingStatusSchema,
  address: z.string().min(1, 'Street address is required'),
  city: z.string().min(1, 'City is required'),
  county: z.string().min(1, 'County is required'),
  state: z.string().default('MD'),
  zipCode: zipCodeSchema,
  phone: phoneSchema,
  website: urlSchema,
  socialLinks: socialLinksSchema,
  coordinates: coordinatesSchema,
  hours: z.array(operatingHoursSchema),
  beerStyles: z.array(beerStyleSchema),
  amenities: z.array(z.string()),
  featured: z.boolean(),
  lastVerified: dateSchema,
  verificationSource: z.string().min(1, 'Verification source is required'),
  verificationStatus: verificationStatusSchema,
  description: z.string(),
  image: urlSchema,

  // --- OPTIONAL / NULLABLE DOMAIN FIELDS ---
  imageAlt: z.string().nullish(),
  imageCredit: z.string().nullish(),
  imageLicense: z.string().nullish(),
  imageLicenseUrl: urlSchema.nullish(),
  imageSourceUrl: urlSchema.nullish(),
  imageIsRepresentative: z.boolean().nullish(),
  logo: urlSchema.nullish(),
  statusUpdatedAt: dateSchema.nullish(),
  statusNotes: z.string().nullish(),
  structuredHours: z.array(dailyHoursSchema).nullish(),
  holidayExceptions: z.array(holidayExceptionSchema).nullish(),
  verification: breweryVerificationSchema.nullish(),
  sourceInfo: z.string().nullish(),

  // --- SANITY EDITORIAL CONTENT FIELDS ---
  highlights: z.array(z.string()).nullish(),
  atmosphere: z.array(z.string()).nullish(),
  editorialRecommendations: z
    .array(
      z.object({
        category: z.string(),
        title: z.string(),
        notes: z.string().nullish(),
      })
    )
    .nullish(),
  curatedContent: z
    .object({
      editorNotes: z.string().nullish(),
      curatedTags: z.array(z.string()).nullish(),
    })
    .nullish(),
  relatedGuides: z.array(z.string()).nullish(),
});

/**
 * Zod Schema for explicit Trail Stop objects in structured itineraries.
 */
export const trailStopSchema = z.object({
  order: z.number({ message: 'Stop order is required' }).int('Stop order must be an integer').min(1, 'Stop order must be at least 1'),
  brewery: brewerySchema,
  isOptional: z.boolean().default(false),
  notes: z.string().nullish(),
  highlight: z.string().nullish(),
  recommendedDuration: z.string().nullish(),
  attractions: z.array(z.string()).nullish(),
});

export const trailTypeSchema = z.enum([
  'walkable_loop',
  'downtown_district',
  'regional_trail',
  'scenic_drive',
]);

/**
 * Zod Schema for Beer Trail domain records structured as detailed itineraries.
 */
export const beerTrailSchema = z.object({
  id: z.string().min(1, 'Trail ID is required'),
  slug: slugSchema,
  name: z.string().min(1, 'Trail name is required'),
  description: z.string(),
  region: marylandRegionSchema,
  trailType: trailTypeSchema.optional(),
  categories: z.array(z.string()).nullish(),
  distance: z.string(),
  duration: z.string(),
  breweries: z.array(brewerySchema),
  stops: z.array(trailStopSchema).min(1, 'At least one stop is required on a trail itinerary'),
  image: urlSchema,
  highlight: z.string(),
  highlights: z.array(z.string()).nullish(),
  nearbyAttractions: z.array(z.string()),
  difficulty: z.string(),
  notes: z.string().nullish(),
});

/**
 * Zod Schema for Travel Guide domain records (reuses brewerySchema).
 */
export const guideTypeSchema = z.enum([
  'brewery_guide',
  'regional_guide',
  'trip_planning',
  'curated_recommendations',
  'education',
]);

export const guideSeoSchema = z.object({
  metaTitle: z.string().nullish(),
  metaDescription: z.string().nullish(),
  keywords: z.array(z.string()).nullish(),
  ogImage: urlSchema.nullish(),
  noIndex: z.boolean().nullish(),
});

export const guideGalleryItemSchema = z.object({
  url: urlSchema,
  caption: z.string().nullish(),
  alt: z.string().nullish(),
});

export const travelGuideSchema = z.object({
  slug: slugSchema,
  title: z.string().min(1, 'Guide title is required'),
  guideType: guideTypeSchema.optional().default('brewery_guide'),
  description: z.string(),
  author: z.string(),
  publishDate: z.string(),
  region: marylandRegionSchema,
  county: z.string().nullish(),
  categories: z.array(z.string()).nullish(),
  content: z.string(),
  image: urlSchema,
  gallery: z.array(guideGalleryItemSchema).nullish(),
  recommendedStops: z.array(brewerySchema),
  relatedTrails: z.array(beerTrailSchema).nullish(),
  relatedGuides: z
    .array(
      z.object({
        slug: slugSchema,
        title: z.string(),
        description: z.string(),
        image: urlSchema,
        guideType: guideTypeSchema.optional(),
      })
    )
    .nullish(),
  tips: z.array(z.string()),
  seo: guideSeoSchema.nullish(),
});

/**
 * Zod Schema for Crowdsourced Brewery Report / Suggestion Submissions
 */
export const breweryReportSchema = z.object({
  breweryId: z.string().min(1, 'Brewery ID is required'),
  brewerySlug: slugSchema,
  breweryName: z.string().min(1, 'Brewery name is required'),
  reportType: reportTypeSchema,
  details: z
    .string()
    .trim()
    .min(5, 'Please provide details with at least 5 characters')
    .max(1000, 'Details cannot exceed 1000 characters'),
  reporterEmail: z
    .string()
    .trim()
    .refine((val) => val === '' || z.string().email().safeParse(val).success, {
      message: 'Please provide a valid email address or leave blank',
    })
    .nullish(),
  reporterName: z.string().trim().max(100).nullish(),
  selectedAmenities: z
    .array(breweryAmenitySchema)
    .transform((amenities) => Array.from(new Set(amenities)))
    .nullish(),
});

/**
 * Zod Schema for public POST /api/recommendations request payloads.
 *
 * Every preference field is optional, but coordinates must be supplied together
 * and unknown properties are rejected so callers cannot smuggle arbitrary data
 * into the recommendation service.
 */
export const recommendationRequestSchema = z
  .strictObject({
    lat: z
      .number({ message: 'Latitude must be a number' })
      .min(-90, 'Latitude must be between -90 and 90')
      .max(90, 'Latitude must be between -90 and 90')
      .optional(),
    lon: z
      .number({ message: 'Longitude must be a number' })
      .min(-180, 'Longitude must be between -180 and 180')
      .max(180, 'Longitude must be between -180 and 180')
      .optional(),
    maxMiles: z
      .number({ message: 'maxMiles must be a number' })
      .positive('maxMiles must be greater than 0')
      .max(500, 'maxMiles cannot exceed 500')
      .optional(),
    limit: z
      .number({ message: 'limit must be a number' })
      .int('limit must be an integer')
      .min(1, 'limit must be at least 1')
      .max(100, 'limit cannot exceed 100')
      .optional(),
    tags: z
      .array(z.string().trim().min(1, 'Tags cannot contain empty values'))
      .max(20, 'A maximum of 20 tags is allowed')
      .optional(),
    amenities: z
      .array(z.string().trim().min(1, 'Amenities cannot contain empty values'))
      .max(20, 'A maximum of 20 amenities is allowed')
      .optional(),
    foodRequired: z.boolean().optional(),
    outdoorSeatingRequired: z.boolean().optional(),
    dogFriendlyRequired: z.boolean().optional(),
    familyFriendlyRequired: z.boolean().optional(),
    breweryType: breweryTypeSchema.optional(),
    beerStyles: z
      .array(z.string().trim().min(1, 'Beer styles cannot contain empty values'))
      .max(20, 'A maximum of 20 beer styles is allowed')
      .optional(),
    region: marylandRegionSchema.optional(),
    includeTemporarilyClosed: z.boolean().optional(),
  })
  .refine((data) => (data.lat === undefined) === (data.lon === undefined), {
    message: 'Both lat and lon must be provided together',
    path: ['lat'],
  });

// ==========================================
// 5. Derived Fields & Helpers
// ==========================================

export interface DerivedBreweryFields {
  fullAddress: string;
  isVerified: boolean;
  hasStructuredHours: boolean;
  isStale: boolean;
  freshness: DataFreshnessInfo;
}

/**
 * Computes derived domain properties from raw Brewery facts.
 */
export function getDerivedBreweryFields(
  brewery: z.infer<typeof brewerySchema>,
  targetDate?: Date
): DerivedBreweryFields {
  const freshness = getDataFreshnessInfo(brewery, targetDate);
  return {
    fullAddress: `${brewery.address}, ${brewery.city}, ${brewery.state || 'MD'} ${brewery.zipCode}`,
    isVerified: brewery.verificationStatus === 'Verified' && !freshness.isStale,
    hasStructuredHours: Array.isArray(brewery.structuredHours) && brewery.structuredHours.length > 0,
    isStale: freshness.isStale,
    freshness,
  };
}

/**
 * Extended Brewery Schema including derived fields.
 */
export const breweryWithDerivedSchema = brewerySchema.extend({
  fullAddress: z.string(),
  isVerified: z.boolean(),
  hasStructuredHours: z.boolean(),
  isStale: z.boolean(),
});

// ==========================================
// 6. Normalization & Format Validation Helpers
// ==========================================

/**
 * Standardizes street address suffix abbreviations and directionals.
 */
export function normalizeStreetAddress(address: string): string {
  let cleaned = address.trim().replace(/\s+/g, ' ');

  // Standardize directional prefixes / suffixes
  cleaned = cleaned
    .replace(/\bN\.\b/gi, 'N')
    .replace(/\bS\.\b/gi, 'S')
    .replace(/\bE\.\b/gi, 'E')
    .replace(/\bW\.\b/gi, 'W')
    .replace(/\bNorth\b/gi, 'N')
    .replace(/\bSouth\b/gi, 'S')
    .replace(/\bEast\b/gi, 'E')
    .replace(/\bWest\b/gi, 'W');

  // Standardize common street suffixes
  cleaned = cleaned
    .replace(/\bStreet\b/gi, 'St')
    .replace(/\bSt\.\b/gi, 'St')
    .replace(/\bAvenue\b/gi, 'Ave')
    .replace(/\bAve\.\b/gi, 'Ave')
    .replace(/\bRoad\b/gi, 'Rd')
    .replace(/\bRd\.\b/gi, 'Rd')
    .replace(/\bBoulevard\b/gi, 'Blvd')
    .replace(/\bBlvd\.\b/gi, 'Blvd')
    .replace(/\bDrive\b/gi, 'Dr')
    .replace(/\bDr\.\b/gi, 'Dr')
    .replace(/\bCourt\b/gi, 'Ct')
    .replace(/\bCt\.\b/gi, 'Ct')
    .replace(/\bParkway\b/gi, 'Pkwy')
    .replace(/\bPkwy\.\b/gi, 'Pkwy')
    .replace(/\bLane\b/gi, 'Ln')
    .replace(/\bLn\.\b/gi, 'Ln');

  return cleaned;
}

/**
 * Standardizes phone numbers into canonical "XXX-XXX-XXXX" format.
 */
export function normalizePhone(phone: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return phone.trim();
}

/**
 * Standardizes URL strings, auto-prefixing missing HTTP/HTTPS protocols.
 */
export function normalizeUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

/**
 * Normalizes raw or inconsistent brewery data into canonical Brewery format before validation.
 * Trims whitespace, normalizes street addresses, formats phone numbers, prefixes URLs.
 */
export function normalizeBreweryData(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') {
    return raw;
  }

  const data = { ...(raw as Record<string, unknown>) };

  if (typeof data.name === 'string') {
    data.name = data.name.trim().replace(/\s+/g, ' ');
  }

  if (typeof data.address === 'string') {
    data.address = normalizeStreetAddress(data.address);
  }

  if (typeof data.city === 'string') {
    data.city = data.city.trim().replace(/\s+/g, ' ');
  }

  if (typeof data.county === 'string') {
    data.county = data.county.trim().replace(/\s+/g, ' ');
  }

  if (!data.state || typeof data.state !== 'string' || !data.state.trim()) {
    data.state = 'MD';
  } else {
    data.state = data.state.trim().toUpperCase();
    if (data.state === 'MARYLAND') {
      data.state = 'MD';
    }
  }

  if (typeof data.zipCode === 'string') {
    data.zipCode = data.zipCode.trim();
  } else if (typeof data.zipCode === 'number') {
    data.zipCode = String(data.zipCode).padStart(5, '0');
  }

  if (typeof data.phone === 'string') {
    data.phone = normalizePhone(data.phone);
  }

  if (typeof data.website === 'string') {
    data.website = normalizeUrl(data.website);
  }

  if (typeof data.image === 'string') {
    data.image = data.image.trim() ? normalizeUrl(data.image) : '/images/brewery-placeholder.svg';
  } else if (!data.image) {
    data.image = '/images/brewery-placeholder.svg';
  }

  if (typeof data.logo === 'string') {
    data.logo = normalizeUrl(data.logo);
  }

  if (data.socialLinks && typeof data.socialLinks === 'object') {
    const socials = { ...(data.socialLinks as Record<string, unknown>) };
    if (typeof socials.facebook === 'string') socials.facebook = normalizeUrl(socials.facebook);
    if (typeof socials.instagram === 'string') socials.instagram = normalizeUrl(socials.instagram);
    if (typeof socials.twitter === 'string') socials.twitter = normalizeUrl(socials.twitter);
    data.socialLinks = socials;
  }

  if (typeof data.description === 'string') {
    data.description = data.description.trim();
  }

  if (data.verificationSource && !data.sourceInfo) {
    data.sourceInfo = String(data.verificationSource);
  } else if (data.sourceInfo && !data.verificationSource) {
    data.verificationSource = String(data.sourceInfo);
  }

  return data;
}

/**
 * Normalizes and validates raw data as a Brewery domain object. Throws formatted Error on failure.
 */
export function normalizeAndValidateBrewery(data: unknown): z.infer<typeof brewerySchema> {
  const normalized = normalizeBreweryData(data);
  return validateBrewery(normalized);
}

/**
 * Normalizes and validates an array of Brewery objects.
 */
export function normalizeAndValidateBreweryList(data: unknown[]): z.infer<typeof brewerySchema>[] {
  if (!Array.isArray(data)) {
    throw new Error('[Runtime Validation Error] Input for normalizeAndValidateBreweryList must be an array');
  }
  return data.map((item, idx) => {
    const normalized = normalizeBreweryData(item);
    const result = brewerySchema.safeParse(normalized);
    if (!result.success) {
      const name = (normalized && typeof normalized === 'object' && 'name' in normalized) ? (normalized as { name: unknown }).name : `Index ${idx}`;
      throw new Error(formatZodError(result.error, `Brewery "${name}"`));
    }
    return result.data;
  });
}

/**
 * Formats a Zod validation error into a useful, human-readable error message.
 */
export function formatZodError(error: z.ZodError, entityContext = 'Record'): string {
  const issuesSummary = error.issues
    .map((issue) => {
      const pathStr = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `  - Field "${pathStr}": ${issue.message}`;
    })
    .join('\n');

  return `[Runtime Validation Error] Invalid ${entityContext}:\n${issuesSummary}`;
}

/**
 * Validates raw data as a Brewery domain object. Throws formatted Error on failure.
 */
export function validateBrewery(data: unknown): z.infer<typeof brewerySchema> {
  const result = brewerySchema.safeParse(data);
  if (!result.success) {
    const context = (data && typeof data === 'object' && 'name' in data) ? `Brewery "${(data as { name: unknown }).name}"` : 'Brewery';
    throw new Error(formatZodError(result.error, context));
  }
  return result.data;
}

/**
 * Safely validates raw data as a BeerTrail.
 */
export function safeValidateBeerTrail(data: unknown) {
  const normalized = normalizeTrailData(data);
  const result = beerTrailSchema.safeParse(normalized);
  if (!result.success) {
    const context = (data && typeof data === 'object' && 'name' in data) ? `Beer Trail "${(data as { name: unknown }).name}"` : 'Beer Trail';
    return {
      success: false as const,
      formattedError: formatZodError(result.error, context),
      error: result.error,
    };
  }
  return {
    success: true as const,
    data: result.data,
  };
}

/**
 * Safely validates raw data as a BreweryReport submission.
 */
export function safeValidateBreweryReport(data: unknown) {
  const result = breweryReportSchema.safeParse(data);
  if (!result.success) {
    return {
      success: false as const,
      formattedError: formatZodError(result.error, 'Brewery Report'),
      error: result.error,
    };
  }
  return {
    success: true as const,
    data: result.data,
  };
}

/**
 * Safely validates raw data as a Brewery.
 */
export function safeValidateBrewery(data: unknown) {
  const result = brewerySchema.safeParse(data);
  if (!result.success) {
    const context = (data && typeof data === 'object' && 'name' in data) ? `Brewery "${(data as { name: unknown }).name}"` : 'Brewery';
    return {
      success: false as const,
      formattedError: formatZodError(result.error, context),
      error: result.error,
    };
  }
  return {
    success: true as const,
    data: result.data,
  };
}

/**
 * Validates an array of Brewery objects.
 */
export function validateBreweryList(data: unknown[]): z.infer<typeof brewerySchema>[] {
  if (!Array.isArray(data)) {
    throw new Error('[Runtime Validation Error] Input for validateBreweryList must be an array');
  }
  return data.map((item, idx) => {
    const result = brewerySchema.safeParse(item);
    if (!result.success) {
      const name = (item && typeof item === 'object' && 'name' in item) ? (item as { name: unknown }).name : `Index ${idx}`;
      throw new Error(formatZodError(result.error, `Brewery "${name}"`));
    }
    return result.data;
  });
}

/**
 * Normalizes raw or legacy trail data into a structured BeerTrail domain format before validation.
 * Ensures explicit stop ordering, maps legacy breweries arrays to stops if missing, and defaults flags.
 */
export function normalizeTrailData(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') {
    return raw;
  }

  const data = { ...(raw as Record<string, unknown>) };

  if (typeof data.name === 'string') {
    data.name = data.name.trim().replace(/\s+/g, ' ');
  }

  if (typeof data.description === 'string') {
    data.description = data.description.trim();
  }

  // Handle structured stops and legacy breweries
  let rawStops: unknown[] = Array.isArray(data.stops) ? data.stops : [];
  const rawBreweries: unknown[] = Array.isArray(data.breweries) ? data.breweries : [];

  if (rawStops.length === 0 && rawBreweries.length > 0) {
    // Map legacy breweries array into structured stops
    rawStops = rawBreweries.map((brewery, idx) => ({
      order: idx + 1,
      brewery: normalizeBreweryData(brewery),
      isOptional: false,
    }));
  } else if (rawStops.length > 0) {
    // Normalize existing stops and ensure order
    rawStops = rawStops.map((stop, idx) => {
      if (!stop || typeof stop !== 'object') return stop;
      const s = { ...(stop as Record<string, unknown>) };
      const orderNum = typeof s.order === 'number' ? s.order : idx + 1;
      const breweryObj = s.brewery ? normalizeBreweryData(s.brewery) : s.brewery;
      return {
        ...s,
        order: orderNum,
        brewery: breweryObj,
        isOptional: typeof s.isOptional === 'boolean' ? s.isOptional : false,
      };
    });

    // Sort stops explicitly by order number ascending
    (rawStops as { order?: number }[]).sort((a, b) => (a?.order || 0) - (b?.order || 0));
  }

  data.stops = rawStops;

  // Always derive/sync breweries array from resolved stops for backwards compatibility
  data.breweries = rawStops
    .map((s: unknown) => (s && typeof s === 'object' && 'brewery' in s) ? (s as { brewery: unknown }).brewery : null)
    .filter(Boolean);

  if (!data.highlight && Array.isArray(data.highlights) && data.highlights.length > 0) {
    data.highlight = String(data.highlights[0]);
  } else if (typeof data.highlight === 'string') {
    data.highlight = data.highlight.trim();
  } else if (!data.highlight) {
    data.highlight = '';
  }

  if (!data.nearbyAttractions || !Array.isArray(data.nearbyAttractions)) {
    data.nearbyAttractions = [];
  }

  return data;
}

/**
 * Normalizes and validates raw data as a BeerTrail domain object.
 */
export function normalizeAndValidateBeerTrail(data: unknown): z.infer<typeof beerTrailSchema> {
  const normalized = normalizeTrailData(data);
  return validateBeerTrail(normalized);
}

/**
 * Normalizes and validates an array of BeerTrail objects.
 */
export function normalizeAndValidateBeerTrailList(data: unknown[]): z.infer<typeof beerTrailSchema>[] {
  if (!Array.isArray(data)) {
    throw new Error('[Runtime Validation Error] Input for normalizeAndValidateBeerTrailList must be an array');
  }
  return data.map((item, idx) => {
    const normalized = normalizeTrailData(item);
    const result = beerTrailSchema.safeParse(normalized);
    if (!result.success) {
      const name = (normalized && typeof normalized === 'object' && 'name' in normalized) ? (normalized as { name: unknown }).name : `Index ${idx}`;
      throw new Error(formatZodError(result.error, `Beer Trail "${name}"`));
    }
    return result.data;
  });
}

/**
 * Validates raw data as a BeerTrail domain object.
 */
export function validateBeerTrail(data: unknown): z.infer<typeof beerTrailSchema> {
  const normalized = normalizeTrailData(data);
  const result = beerTrailSchema.safeParse(normalized);
  if (!result.success) {
    const context = (data && typeof data === 'object' && 'name' in data) ? `Beer Trail "${(data as { name: unknown }).name}"` : 'Beer Trail';
    throw new Error(formatZodError(result.error, context));
  }
  return result.data;
}

/**
 * Safely validates raw data as a TravelGuide.
 */
export function safeValidateTravelGuide(data: unknown) {
  const result = travelGuideSchema.safeParse(data);
  if (!result.success) {
    const context = (data && typeof data === 'object' && 'title' in data) ? `Travel Guide "${(data as { title: unknown }).title}"` : 'Travel Guide';
    return {
      success: false as const,
      formattedError: formatZodError(result.error, context),
      error: result.error,
    };
  }
  return {
    success: true as const,
    data: result.data,
  };
}

/**
 * Validates an array of BeerTrail objects.
 */
export function validateBeerTrailList(data: unknown[]): z.infer<typeof beerTrailSchema>[] {
  if (!Array.isArray(data)) {
    throw new Error('[Runtime Validation Error] Input for validateBeerTrailList must be an array');
  }
  return data.map((item, idx) => {
    const normalized = normalizeTrailData(item);
    const result = beerTrailSchema.safeParse(normalized);
    if (!result.success) {
      const name = (item && typeof item === 'object' && 'name' in item) ? (item as { name: unknown }).name : `Index ${idx}`;
      throw new Error(formatZodError(result.error, `Beer Trail "${name}"`));
    }
    return result.data;
  });
}

/**
 * Validates raw data as a TravelGuide domain object.
 */
export function validateTravelGuide(data: unknown): z.infer<typeof travelGuideSchema> {
  const result = travelGuideSchema.safeParse(data);
  if (!result.success) {
    const context = (data && typeof data === 'object' && 'title' in data) ? `Travel Guide "${(data as { title: unknown }).title}"` : 'Travel Guide';
    throw new Error(formatZodError(result.error, context));
  }
  return result.data;
}

/**
 * Validates an array of TravelGuide objects.
 */
export function validateTravelGuideList(data: unknown[]): z.infer<typeof travelGuideSchema>[] {
  if (!Array.isArray(data)) {
    throw new Error('[Runtime Validation Error] Input for validateTravelGuideList must be an array');
  }
  return data.map((item, idx) => {
    const result = travelGuideSchema.safeParse(item);
    if (!result.success) {
      const title = (item && typeof item === 'object' && 'title' in item) ? (item as { title: unknown }).title : `Index ${idx}`;
      throw new Error(formatZodError(result.error, `Travel Guide "${title}"`));
    }
    return result.data;
  });
}

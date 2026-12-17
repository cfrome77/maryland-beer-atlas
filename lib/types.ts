import { z } from 'zod';
import {
  marylandRegionSchema,
  breweryTypeSchema,
  breweryOperatingStatusSchema,
  coordinatesSchema,
  operatingHoursSchema,
  timePeriodSchema,
  dailyHoursSchema,
  holidayExceptionSchema,
  verificationSourceTypeSchema,
  verificationConfidenceSchema,
  verificationStatusSchema,
  fieldVerificationSchema,
  breweryVerificationSchema,
  brewerySchema,
  trailStopSchema,
  beerTrailSchema,
  travelGuideSchema,
  guideTypeSchema,
  guideSeoSchema,
  guideGalleryItemSchema,
  reportTypeSchema,
  breweryReportSchema,
  breweryReportStatusSchema,
  breweryAmenitySchema,
} from './validations/schemas';

/**
 * Maryland Beer Atlas - Domain Models & Data Boundaries Architecture
 *
 * Types are aligned with and inferred directly from Zod validation schemas
 * to ensure compile-time TypeScript type safety matches runtime validation.
 */

export type MarylandRegion = z.infer<typeof marylandRegionSchema>;
export type BreweryType = z.infer<typeof breweryTypeSchema>;
export { BEER_STYLES, type BeerStyle } from './constants/beer-styles';
export { BREWERY_AMENITIES, type BreweryAmenity } from './constants/amenities';
export {
  AMENITY_GROUPS,
  AMENITY_GROUP_IDS,
  getAmenityGroup,
  getAmenityGroupByLabel,
  getAmenityGroups,
  getUngroupedAmenities,
  matchesAmenityGroup,
  type AmenityGroup,
  type AmenityGroupId,
} from './constants/amenity-groups';
export { breweryAmenitySchema };
export type BreweryOperatingStatus = z.infer<typeof breweryOperatingStatusSchema>;
export type VerificationSourceType = z.infer<typeof verificationSourceTypeSchema>;
export type VerificationConfidence = z.infer<typeof verificationConfidenceSchema>;
export type VerificationStatus = z.infer<typeof verificationStatusSchema>;

export type OperationalCategory = 'permanently_closed' | 'temporarily_closed' | 'open' | 'hours_unavailable';

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export type Coordinates = z.infer<typeof coordinatesSchema>;
export type OperatingHours = z.infer<typeof operatingHoursSchema>;
export type TimePeriod = z.infer<typeof timePeriodSchema>;
export type DailyHours = z.infer<typeof dailyHoursSchema>;
export type HolidayException = z.infer<typeof holidayExceptionSchema>;

export type FieldVerification = z.infer<typeof fieldVerificationSchema>;
export type BreweryVerification = z.infer<typeof breweryVerificationSchema>;

export type GuideType = z.infer<typeof guideTypeSchema>;
export type GuideSeo = z.infer<typeof guideSeoSchema>;
export type GuideGalleryItem = z.infer<typeof guideGalleryItemSchema>;

export type ReportType = z.infer<typeof reportTypeSchema>;
export type BreweryReportStatus = z.infer<typeof breweryReportStatusSchema>;
export type BreweryReport = z.infer<typeof breweryReportSchema>;
export type StoredBreweryReport = BreweryReport & {
  id: string;
  status: BreweryReportStatus;
  submittedAt: string;
};

export type Brewery = z.infer<typeof brewerySchema>;
export type TrailStop = z.infer<typeof trailStopSchema>;
export type BeerTrail = z.infer<typeof beerTrailSchema>;
export type TravelGuide = z.infer<typeof travelGuideSchema>;

export type {
  DataFreshnessInfo,
  FieldVerificationState,
  FreshnessCategory,
  VerificationBadgeInfo,
  VerificationScope,
  VerificationScopeInfo,
} from './utils/freshness';
export type { BreweryCoordinates, BreweryDirectionsUrls } from './utils/directions';

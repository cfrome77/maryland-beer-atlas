import { describe, expect, it } from 'vitest';
import { canonicalBreweries, mockGuides, mockTrails } from '../mock-data';

// Every stock photo used by curated records is reviewed by hand for beer or
// taproom subject matter. Keep this list in sync when adding a new image.
const APPROVED_UNSPLASH_PHOTO_IDS = new Set([
  '1514933651103-005eec06c04b', // taproom bar
  '1518176258769-f227c798150e', // beer glass on a bar
  '1532634922-8fe0b757fb13', // table with beers and food
  '1535958636474-b021ee887b13', // beer being poured
  '1566633806327-68e152aaf26d', // beer poured into a glass
  '1569937755861-22f34e3ce88f', // group sharing beers
  '1571613316887-6f8d5cbf7ef7', // beer close-up
  '1574096079513-d8259312b785', // historic bar interior
  '1584225065152-4a1454aa3d4e', // tap handles
  '1608270586620-248524c67de9', // beer mug
  '1649798510566-4a52cd4fe463', // beer flight
  '1720694924759-2a2daaa98987', // brewery taproom
]);

const KNOWN_NON_BEER_PHOTO_IDS = new Set([
  '1464822759023-fed622ff2c3b', // mountain landscape
  '1507525428034-b723cf961d3e', // beach
  '1513558161293-cdaf765ed2fd', // cocktail
  '1550345332-09e3ac987658', // gym equipment
  '1581009146145-b5ef050c2e1e', // gym equipment
]);

function unsplashPhotoId(url: string): string | null {
  const match = url.match(/images\.unsplash\.com\/photo-([0-9a-f-]+)/i);
  return match?.[1] ?? null;
}

const records = [
  ...canonicalBreweries.map((brewery) => ({ label: brewery.name, image: brewery.image })),
  ...mockTrails.map((trail) => ({ label: trail.name, image: trail.image })),
  ...mockGuides.map((guide) => ({ label: guide.title, image: guide.image })),
];

describe('Curated brewery, trail, and guide imagery', () => {
  it('uses only reviewed beer or taproom photography', () => {
    for (const record of records) {
      const photoId = unsplashPhotoId(record.image);
      if (!photoId) continue;

      expect(
        APPROVED_UNSPLASH_PHOTO_IDS.has(photoId),
        `${record.label} uses unreviewed stock photo ${photoId}`
      ).toBe(true);
    }
  });

  it('never falls back to a known non-beer stock photo', () => {
    for (const record of records) {
      const photoId = unsplashPhotoId(record.image);
      if (!photoId) continue;

      expect(
        KNOWN_NON_BEER_PHOTO_IDS.has(photoId),
        `${record.label} still uses non-beer stock photo ${photoId}`
      ).toBe(false);
    }
  });

  it('gives every curated brewery a usable image', () => {
    const missing = canonicalBreweries
      .filter((brewery) => !brewery.image?.trim())
      .map((brewery) => brewery.name);

    expect(missing).toEqual([]);
  });

  it('gives every curated brewery a distinct photo', () => {
    const photoIds = canonicalBreweries
      .map((brewery) => unsplashPhotoId(brewery.image))
      .filter((photoId): photoId is string => Boolean(photoId));

    expect(new Set(photoIds).size).toBe(photoIds.length);
  });

  it('gives every trail and guide a distinct photo within its section', () => {
    const sections = [
      mockTrails.map((trail) => trail.image),
      mockGuides.map((guide) => guide.image),
    ];

    for (const images of sections) {
      const photoIds = images
        .map(unsplashPhotoId)
        .filter((photoId): photoId is string => Boolean(photoId));

      expect(new Set(photoIds).size).toBe(photoIds.length);
    }
  });
});

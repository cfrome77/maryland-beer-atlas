/**
 * Maryland Beer Atlas - Visitor-Facing Amenity Groups
 *
 * The canonical brewery records store specific amenity strings (for example
 * "Outdoor Pine Grove" or "Togo Cans"). Visitors plan around a small set of
 * needs, so browsing and display use these consolidated groups while the raw
 * strings remain available for detail pages and structured data.
 */

export interface AmenityGroup {
  id: string;
  label: string;
  description: string;
  members: readonly string[];
}

export const AMENITY_GROUPS = [
  {
    id: 'food',
    label: 'Food',
    description: 'Kitchen, food trucks, or snacks on site',
    members: ['Food Vendors', 'Food Trucks', 'Full Food Menu', 'Pizza Kitchen'],
  },
  {
    id: 'outdoor',
    label: 'Outdoor Seating',
    description: 'Patios, beer gardens, and open-air seating',
    members: [
      'Creek-Front Seating',
      'Huge Outdoor Seating Area',
      'Large Beer Hall',
      'Outdoor Patio',
      'Outdoor Pine Grove',
      'Outdoor Plaza',
      'Outdoor Seating',
      'Spacious Beer Garden',
    ],
  },
  {
    id: 'dog-friendly',
    label: 'Dog Friendly',
    description: 'Dogs welcome in the taproom or outdoor areas',
    members: ['Dog Friendly'],
  },
  {
    id: 'family-friendly',
    label: 'Family Friendly',
    description: 'Kid-friendly taprooms and open spaces',
    members: ['Kid Friendly'],
  },
  {
    id: 'live-music',
    label: 'Live Music & Events',
    description: 'Live music, trivia, and weekly events',
    members: ['Arcade Games', 'Live Music', 'Trivia Nights', 'Weekly Events'],
  },
  {
    id: 'tours',
    label: 'Tours & Tastings',
    description: 'Brewery tours, flights, and guided tastings',
    members: ['Brewery Tours', 'Tasting Flight', 'Tasting Room'],
  },
  {
    id: 'to-go',
    label: 'Beer To-Go',
    description: 'Cans, merch, and beer to take home',
    members: ['Cans To-Go', 'Merch Shop', 'Merchandise', 'Togo Cans'],
  },
] as const satisfies readonly AmenityGroup[];

export type AmenityGroupId = (typeof AMENITY_GROUPS)[number]['id'];

export const AMENITY_GROUP_IDS: AmenityGroupId[] = AMENITY_GROUPS.map(
  (group) => group.id
);

export function getAmenityGroup(groupId: string): AmenityGroup | undefined {
  return AMENITY_GROUPS.find((group) => group.id === groupId);
}

export function getAmenityGroupByLabel(label: string): AmenityGroup | undefined {
  const normalized = label.toLowerCase();
  return AMENITY_GROUPS.find(
    (group) =>
      group.label.toLowerCase() === normalized ||
      group.members.some((member) => member.toLowerCase() === normalized)
  );
}

export function getAmenityGroups(amenities: readonly string[]): AmenityGroup[] {
  if (!Array.isArray(amenities) || amenities.length === 0) return [];

  return AMENITY_GROUPS.filter((group) =>
    group.members.some((member) => amenities.includes(member))
  );
}

export function matchesAmenityGroup(
  amenities: readonly string[],
  groupId: string
): boolean {
  const group = getAmenityGroup(groupId);
  if (!group) return false;
  return group.members.some((member) => amenities.includes(member));
}

/**
 * Raw amenities that are not represented by a visitor-facing group. Detail
 * pages use these for an optional "All features" list.
 */
export function getUngroupedAmenities(amenities: readonly string[]): string[] {
  if (!Array.isArray(amenities)) return [];
  return amenities.filter(
    (amenity) =>
      !AMENITY_GROUPS.some((group) =>
        (group.members as readonly string[]).includes(amenity)
      )
  );
}

import { Beer, Dog, Factory, Music, ShoppingBag, Trees, Users, Utensils } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Brewery } from '@/lib/types';
import { matchesAmenityGroup } from '@/lib/constants/amenity-groups';

export type CategoryFilterable = Pick<Brewery, 'amenities' | 'type'>;

export interface CategoryDefinition {
  name: string;
  badge: string;
  title: string;
  desc: string;
  icon: ReactNode;
  filterFn: (brewery: CategoryFilterable) => boolean;
}

export const CATEGORY_MAP: Record<string, CategoryDefinition> = {
  'dog-friendly': {
    name: 'Dog Friendly',
    badge: 'Amenity Category',
    title: 'Dog-Friendly Breweries in Maryland',
    desc: 'Explore pet- and dog-friendly breweries across Maryland. Enjoy craft drinks, bring your dog to outdoor beer gardens, and relax on patio seating.',
    icon: <Dog className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'dog-friendly'),
  },
  'outdoor-seating': {
    name: 'Outdoor Seating',
    badge: 'Amenity Category',
    title: 'Outdoor Seating Breweries in Maryland',
    desc: 'Find Maryland breweries with patios, beer gardens, and outdoor seating. Enjoy fresh air and a local pint on a sunny day.',
    icon: <Trees className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'outdoor'),
  },
  food: {
    name: 'Food & Food Trucks',
    badge: 'Amenity Category',
    title: 'Maryland Breweries with Food & Food Trucks',
    desc: 'Browse Maryland breweries with kitchens, food trucks, or nearby bites so you can pair a meal with your pint.',
    icon: <Utensils className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'food'),
  },
  'family-friendly': {
    name: 'Family Friendly',
    badge: 'Amenity Category',
    title: 'Family-Friendly Breweries in Maryland',
    desc: 'Find Maryland taprooms that welcome families and kids, with space for everyone to enjoy a day out.',
    icon: <Users className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'family-friendly'),
  },
  'live-music': {
    name: 'Live Music',
    badge: 'Amenity Category',
    title: 'Maryland Breweries with Live Music',
    desc: 'Catch live music at Maryland breweries. Browse taprooms and beer gardens with regular bands and events.',
    icon: <Music className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'live-music'),
  },
  tours: {
    name: 'Brewery Tours',
    badge: 'Amenity Category',
    title: 'Maryland Breweries with Tours',
    desc: 'Go behind the scenes at Maryland breweries offering guided tours and tasting room visits.',
    icon: <Beer className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'tours'),
  },
  'to-go': {
    name: 'Beer To-Go',
    badge: 'Amenity Category',
    title: 'Maryland Breweries with Beer To-Go',
    desc: 'Find Maryland breweries selling cans, bottles, crowlers, and growlers to take home.',
    icon: <ShoppingBag className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => matchesAmenityGroup(b.amenities, 'to-go'),
  },
  microbrewery: {
    name: 'Microbrewery',
    badge: 'Brewery Type',
    title: 'Local Microbreweries in Maryland',
    desc: 'Discover independent microbreweries in Maryland. Taste local small-batch IPAs, stouts, and experimental craft brews brewed with community passion.',
    icon: <Beer className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => b.type === 'Microbrewery',
  },
  brewpub: {
    name: 'Brewpub',
    badge: 'Brewery Type',
    title: 'Best Brewpubs in Maryland | Food & Craft Beer',
    desc: 'Browse prime craft beer dining experiences in Maryland. These top-rated brewpubs serve fresh house-brewed pints perfectly paired with artisanal kitchen menus.',
    icon: <Utensils className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => b.type === 'Brewpub',
  },
  production: {
    name: 'Production Brewery',
    badge: 'Brewery Type',
    title: 'Production Breweries in Maryland | Tasting Rooms',
    desc: 'Discover large-scale production breweries in Maryland. Tour commercial brewing facilities, explore industrial tasting rooms, and try flagship craft beers.',
    icon: <Factory className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => b.type === 'Production',
  },
  'farm-brewery': {
    name: 'Farm Brewery',
    badge: 'Brewery Type',
    title: 'Farm Breweries in Maryland | Open-Air Taprooms',
    desc: 'Experience scenic farm-to-glass brewing in Maryland. Farm breweries operate on active rural agricultural lands, offering family-friendly open spaces.',
    icon: <Trees className="w-4 h-4 text-amber-400" />,
    filterFn: (b) => b.type === 'Farm Brewery',
  },
};

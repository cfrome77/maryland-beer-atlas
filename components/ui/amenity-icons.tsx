import {
  Beer,
  Dog,
  Music,
  ShoppingBag,
  TreePine,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { AmenityGroupId } from '@/lib/constants/amenity-groups';

export const AMENITY_GROUP_ICONS: Record<AmenityGroupId, LucideIcon> = {
  food: Utensils,
  outdoor: TreePine,
  'dog-friendly': Dog,
  'family-friendly': Users,
  'live-music': Music,
  tours: Beer,
  'to-go': ShoppingBag,
};

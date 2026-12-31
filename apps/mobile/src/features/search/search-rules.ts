// Pure rules for the Client search screen: choices and the words shown. No phone code, so it is easy to test.
import { formatPesos } from '@/lib/money';

export const RADIUS_OPTIONS = [1, 3, 5, 10] as const;
export type Radius = (typeof RADIUS_OPTIONS)[number];

export const RATING_OPTIONS = [
  { label: 'Any rating', value: 0 },
  { label: '4 stars and up', value: 4 },
  { label: '4.5 and up', value: 4.5 },
] as const;

export type Availability = 'available' | 'busy' | 'offline';

export type SpecialistResult = {
  specialist_id: string;
  full_name: string;
  bio: string;
  starts_at_centavos: number;
  rating_avg: number;
  rating_count: number;
  availability: Availability;
  area_label: string | null;
  distance_km: number;
};

/** The next wider distance, or null when already at the widest. */
export function widerRadius(r: number): Radius | null {
  const next = RADIUS_OPTIONS.find((o) => o > r);
  return next ?? null;
}

export function distanceText(km: number): string {
  if (km < 0.1) return 'Right here';
  return `${km.toFixed(1)} km away`;
}

export function availabilityText(a: Availability): string {
  return a === 'available' ? 'Available' : a === 'busy' ? 'Busy' : 'Offline';
}

export function ratingText(avg: number, count: number): string {
  return count === 0 ? 'New' : `${Number(avg).toFixed(1)} (${count})`;
}

export function startsAtText(centavos: number): string {
  return `From ${formatPesos(centavos)}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

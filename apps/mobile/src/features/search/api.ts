// The Client search calls. Words for the screens live in copy.ts; rules in search-rules.ts.
import type { SpecialistResult } from '@/features/search/search-rules';
import { copy } from '@/lib/copy';
import { plainError } from '@/lib/specialist';
import { supabase } from '@/lib/supabase';

export type Category = { id: string; name: string; pricing_style: 'quote' | 'day_rate'; sort_order: number };
export type Address = {
  id: string; label: string; line_text: string; area_label: string | null; is_default: boolean; lat: number; lng: number;
};

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase.rpc('list_categories');
  if (error) throw new Error(copy.client.find.loadFailed);
  return (data ?? []) as Category[];
}

export async function listAddresses(): Promise<Address[]> {
  const { data, error } = await supabase.rpc('list_addresses');
  if (error) throw new Error(copy.client.find.loadFailed);
  return (data ?? []) as Address[];
}

export async function searchSpecialists(args: {
  categoryId: string; lat: number; lng: number; radiusKm: number; minRating: number;
}): Promise<SpecialistResult[]> {
  const { data, error } = await supabase.rpc('search_specialists', {
    p_category: args.categoryId, p_lat: args.lat, p_lng: args.lng, p_radius_km: args.radiusKm, p_min_rating: args.minRating,
  });
  if (error) throw new Error(copy.client.find.loadFailed);
  return (data ?? []) as SpecialistResult[];
}

/** Returns null when saved, or a plain sentence when not. */
export async function saveAddress(a: { label: string; line: string; lat: number; lng: number; makeDefault: boolean }): Promise<string | null> {
  const { error } = await supabase.rpc('save_address', {
    p_label: a.label, p_line_text: a.line, p_lat: a.lat, p_lng: a.lng, p_make_default: a.makeDefault,
  });
  return error ? plainError(error.message) : null;
}

export async function setDefaultAddress(id: string): Promise<string | null> {
  const { error } = await supabase.rpc('set_default_address', { p_id: id });
  return error ? plainError(error.message) : null;
}

export async function deleteAddress(id: string): Promise<string | null> {
  const { error } = await supabase.rpc('delete_address', { p_id: id });
  return error ? plainError(error.message) : null;
}

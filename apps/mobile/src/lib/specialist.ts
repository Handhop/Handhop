// Everything the Specialist screens ask of the server, in one place.
import { File } from 'expo-file-system';

import { shrinkPhoto } from '@/lib/image';
import { copy } from '@/lib/copy';
import { supabase } from '@/lib/supabase';

export type SpecialistStatus = 'none' | 'waiting' | 'approved' | 'rejected';
export type Availability = 'available' | 'busy' | 'offline';

export type SpecialistState = {
  status: SpecialistStatus;
  rejectedReason: string | null;
  availability: Availability;
  area: string | null;
};

export const NO_SPECIALIST: SpecialistState = { status: 'none', rejectedReason: null, availability: 'offline', area: null };

/** Database errors look like "outside_area: Handhop isn't in this area yet." The screen shows only the sentence. */
export function plainError(message: string | undefined | null): string {
  if (!message) return copy.errors.generic;
  const match = /^[a-z_]+: (.+)$/s.exec(message);
  return match ? match[1] : copy.errors.generic;
}

export async function loadSpecialist(userId: string): Promise<SpecialistState> {
  const { data } = await supabase
    .from('specialists')
    .select('approval_state, rejected_reason, availability, service_area_label')
    .eq('profile_id', userId)
    .maybeSingle();
  if (!data) return NO_SPECIALIST;
  return {
    status: data.approval_state as SpecialistStatus,
    rejectedReason: data.rejected_reason,
    availability: data.availability as Availability,
    area: data.service_area_label,
  };
}

export async function loadAreas(): Promise<string[]> {
  const { data } = await supabase.from('launch_areas').select('name').eq('is_open', true).order('name');
  return (data ?? []).map((row) => row.name);
}

/** Shrinks the photo, asks signed-upload for a link, sends it, and returns where it was stored. */
export async function uploadIdPhoto(
  photo: { uri: string; width: number; height: number },
  bucket: 'ids' | 'topup-proofs' = 'ids',
): Promise<string> {
  const small = await shrinkPhoto(photo.uri, photo.width, photo.height);
  const { data, error } = await supabase.functions.invoke('signed-upload', {
    body: { bucket, extension: 'jpg' },
  });
  if (error || !data?.path || !data?.token) {
    if (__DEV__) console.warn('signed-upload failed:', error, data);
    throw new Error(copy.errors.generic);
  }

  // Read the file with Expo's file tool. fetch() on a phone file address does not return the real photo bytes.
  const bytes = await new File(small).arrayBuffer();
  const sent = await supabase.storage.from(bucket).uploadToSignedUrl(data.path, data.token, bytes, {
    contentType: 'image/jpeg',
  });
  if (sent.error) {
    if (__DEV__) console.warn('upload failed:', sent.error);
    throw new Error(copy.errors.generic);
  }
  return data.path as string;
}

/** Returns null when it worked, or a plain sentence when it did not. */
export async function registerSpecialist(input: {
  idNumber: string;
  idPhotoPath: string;
  selfiePath: string;
  area: string;
}): Promise<string | null> {
  const { error } = await supabase.rpc('register_specialist', {
    p_id_number: input.idNumber,
    p_id_photo_path: input.idPhotoPath,
    p_selfie_path: input.selfiePath,
    p_area: input.area,
  });
  return error ? plainError(error.message) : null;
}

export async function setAvailability(status: Availability): Promise<string | null> {
  const { error } = await supabase.rpc('set_availability', { p_status: status });
  return error ? plainError(error.message) : null;
}

export type CategoryPrice = { categoryId: string; name: string; startsAtCentavos: number | null };

/** Every category, with the "starts at" price this Specialist set (or null). */
export async function loadCategoryPrices(userId: string): Promise<CategoryPrice[]> {
  const [cats, mine] = await Promise.all([
    supabase.from('categories').select('id, name').eq('is_active', true).order('sort_order'),
    supabase.from('specialist_categories').select('category_id, starts_at_centavos').eq('specialist_id', userId),
  ]);
  const prices = new Map((mine.data ?? []).map((row) => [row.category_id, row.starts_at_centavos as number]));
  return (cats.data ?? []).map((c) => ({ categoryId: c.id, name: c.name, startsAtCentavos: prices.get(c.id) ?? null }));
}

/** Saves the prices. A category with no price is removed from the Specialist's list. */
export async function saveCategoryPrices(userId: string, rows: CategoryPrice[]): Promise<string | null> {
  const keep = rows.filter((r) => r.startsAtCentavos !== null);
  const drop = rows.filter((r) => r.startsAtCentavos === null).map((r) => r.categoryId);

  if (keep.length > 0) {
    const { error } = await supabase.from('specialist_categories').upsert(
      keep.map((r) => ({ specialist_id: userId, category_id: r.categoryId, starts_at_centavos: r.startsAtCentavos })),
    );
    if (error) return copy.errors.generic;
  }
  if (drop.length > 0) {
    const { error } = await supabase.from('specialist_categories').delete().eq('specialist_id', userId).in('category_id', drop);
    if (error) return copy.errors.generic;
  }
  return null;
}

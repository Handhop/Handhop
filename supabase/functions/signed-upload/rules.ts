// Who may upload where. Pure rules, no network, so they are easy to test.
// index.ts gathers the facts (who is calling, which booking, how many photos) and asks decideUpload.

export type Bucket = 'ids' | 'booking-photos' | 'report-photos';

export type UploadFacts = {
  bucket: string;
  userId: string;
  role: 'client' | 'specialist' | 'admin' | null;
  // For the two job buckets: the booking asked about, read as the caller (a stranger gets null).
  bookingId: string | null;
  booking: { client_id: string; specialist_id: string | null } | null;
  // How many report photos this person already has for this booking (limit 3 each).
  existingReportPhotos: number;
  // A random file name, passed in so tests can predict it.
  fileName: string;
};

export type UploadDecision =
  | { ok: true; bucket: Bucket; path: string }
  | { ok: false; code: string; message: string };

export const MAX_REPORT_PHOTOS = 3;
const NOT_ALLOWED: UploadDecision = { ok: false, code: 'not_allowed', message: "You can't do that." };

const isBucket = (b: string): b is Bucket => b === 'ids' || b === 'booking-photos' || b === 'report-photos';

export function decideUpload(f: UploadFacts): UploadDecision {
  if (!isBucket(f.bucket)) return NOT_ALLOWED;

  if (f.bucket === 'ids') {
    // Only Specialists send an ID, and only into their own folder.
    if (f.role !== 'specialist') return NOT_ALLOWED;
    return { ok: true, bucket: 'ids', path: `${f.userId}/${f.fileName}` };
  }

  // The two job buckets are filed under the booking id.
  if (!f.bookingId || !f.booking) return NOT_ALLOWED;
  const isClient = f.booking.client_id === f.userId;
  const isSpecialist = f.booking.specialist_id === f.userId;

  if (f.bucket === 'booking-photos') {
    // Before and after photos come from the booking's Specialist only.
    if (!isSpecialist) return NOT_ALLOWED;
    return { ok: true, bucket: 'booking-photos', path: `${f.bookingId}/${f.fileName}` };
  }

  // report-photos: either person on the booking, up to 3 each.
  if (!isClient && !isSpecialist) return NOT_ALLOWED;
  if (f.existingReportPhotos >= MAX_REPORT_PHOTOS) {
    return { ok: false, code: 'too_many_photos', message: 'You can add up to 3 photos.' };
  }
  return { ok: true, bucket: 'report-photos', path: `${f.bookingId}/${f.userId}/${f.fileName}` };
}

// T138: signed-upload lets only the right person upload to each bucket.
// Runs with Deno (`deno test`) and with Node 22 (`node --experimental-strip-types --test`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { decideUpload, type UploadFacts } from './rules.ts';

const CLIENT = 'c0000000-0000-4000-8000-000000000001';
const SPECIALIST = 'b0000000-0000-4000-8000-000000000002';
const STRANGER = 'd0000000-0000-4000-8000-000000000009';
const BOOKING = 'aaaaaaaa-0000-4000-8000-000000000001';

const facts = (over: Partial<UploadFacts>): UploadFacts => ({
  bucket: 'ids',
  userId: SPECIALIST,
  role: 'specialist',
  bookingId: null,
  booking: null,
  existingReportPhotos: 0,
  fileName: 'file.jpg',
  ...over,
});
const job = { client_id: CLIENT, specialist_id: SPECIALIST };

test('a Specialist uploads an ID into their own folder', () => {
  assert.deepEqual(decideUpload(facts({})), { ok: true, bucket: 'ids', path: `${SPECIALIST}/file.jpg` });
});

test('a Specialist uploads a payment screenshot into their own folder', () => {
  assert.deepEqual(decideUpload(facts({ bucket: 'topup-proofs' })), { ok: true, bucket: 'topup-proofs', path: `${SPECIALIST}/file.jpg` });
});

test('a Client cannot upload a payment screenshot', () => {
  assert.equal(decideUpload(facts({ bucket: 'topup-proofs', userId: CLIENT, role: 'client' })).ok, false);
});

test('a Client cannot upload an ID', () => {
  const r = decideUpload(facts({ userId: CLIENT, role: 'client' }));
  assert.equal(r.ok, false);
});

test('an unknown bucket is refused', () => {
  assert.equal(decideUpload(facts({ bucket: 'avatars' })).ok, false);
});

test("the booking's Specialist can add job photos", () => {
  const r = decideUpload(facts({ bucket: 'booking-photos', bookingId: BOOKING, booking: job }));
  assert.deepEqual(r, { ok: true, bucket: 'booking-photos', path: `${BOOKING}/file.jpg` });
});

test('the Client cannot add job photos', () => {
  const r = decideUpload(facts({ bucket: 'booking-photos', userId: CLIENT, role: 'client', bookingId: BOOKING, booking: job }));
  assert.equal(r.ok, false);
});

test('a stranger (booking not visible to them) is refused', () => {
  const r = decideUpload(facts({ bucket: 'booking-photos', userId: STRANGER, role: 'specialist', bookingId: BOOKING, booking: null }));
  assert.equal(r.ok, false);
});

test('a job bucket without a booking id is refused', () => {
  assert.equal(decideUpload(facts({ bucket: 'report-photos' })).ok, false);
});

test('both people on the booking can add report photos, filed under their own id', () => {
  const c = decideUpload(facts({ bucket: 'report-photos', userId: CLIENT, role: 'client', bookingId: BOOKING, booking: job }));
  const s = decideUpload(facts({ bucket: 'report-photos', bookingId: BOOKING, booking: job }));
  assert.deepEqual(c, { ok: true, bucket: 'report-photos', path: `${BOOKING}/${CLIENT}/file.jpg` });
  assert.deepEqual(s, { ok: true, bucket: 'report-photos', path: `${BOOKING}/${SPECIALIST}/file.jpg` });
});

test('a stranger cannot add report photos', () => {
  const r = decideUpload(facts({ bucket: 'report-photos', userId: STRANGER, role: 'client', bookingId: BOOKING, booking: { client_id: CLIENT, specialist_id: SPECIALIST } }));
  assert.equal(r.ok, false);
});

test('the fourth report photo from one person is refused, the third is fine', () => {
  const third = decideUpload(facts({ bucket: 'report-photos', bookingId: BOOKING, booking: job, existingReportPhotos: 2 }));
  const fourth = decideUpload(facts({ bucket: 'report-photos', bookingId: BOOKING, booking: job, existingReportPhotos: 3 }));
  assert.equal(third.ok, true);
  assert.deepEqual(fourth, { ok: false, code: 'too_many_photos', message: 'You can add up to 3 photos.' });
});

test('a Specialist with too many files in their folder is stopped', () => {
  const out = decideUpload({
    bucket: 'topup-proofs', userId: 'u1', role: 'specialist', bookingId: null, booking: null,
    existingReportPhotos: 0, filesInOwnFolder: 30, fileName: 'a.jpg',
  });
  assert.equal(out.ok, false);
  if (!out.ok) assert.equal(out.code, 'too_many_files');
});

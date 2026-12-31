// signed-upload: the one door for every photo upload (ids, topup-proofs, booking-photos, report-photos).
// It checks who the caller is, asks the rules in rules.ts, and hands back a short-lived upload link.
// Moving photos to another store later (for example Cloudflare R2) means changing only this file.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { decideUpload } from './rules.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ code: 'not_allowed', message: "You can't do that." }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const authHeader = req.headers.get('Authorization') ?? '';

  // Everything about the caller is read with THEIR login, so row-level rules still apply.
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData } = await asUser.auth.getUser();
  const user = userData?.user;
  if (!user) return json({ code: 'not_allowed', message: "You can't do that." }, 401);

  let input: { bucket?: string; booking_id?: string; extension?: string };
  try {
    input = await req.json();
  } catch {
    return json({ code: 'bad_request', message: 'Something went wrong. Try again.' }, 400);
  }

  const { data: profile } = await asUser.from('profiles').select('role').eq('id', user.id).maybeSingle();
  const bookingId = input.booking_id ?? null;

  let booking = null;
  if (bookingId) {
    const { data } = await asUser
      .from('bookings')
      .select('client_id, specialist_id')
      .eq('id', bookingId)
      .maybeSingle();
    booking = data;
  }

  // The service key is used only here, only to make the signed link.
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  let existingReportPhotos = 0;
  if (input.bucket === 'report-photos' && bookingId) {
    const { data: files } = await admin.storage.from('report-photos').list(`${bookingId}/${user.id}`);
    existingReportPhotos = files?.length ?? 0;
  }

  let filesInOwnFolder = 0;
  if (input.bucket === 'ids' || input.bucket === 'topup-proofs') {
    const { data: mine } = await admin.storage.from(input.bucket).list(user.id, { limit: 100 });
    filesInOwnFolder = mine?.length ?? 0;
  }

  const ext = input.extension === 'png' ? 'png' : 'jpg';
  const decision = decideUpload({
    bucket: input.bucket ?? '',
    userId: user.id,
    role: (profile?.role ?? null) as 'client' | 'specialist' | 'admin' | null,
    bookingId,
    booking,
    existingReportPhotos,
    filesInOwnFolder,
    fileName: `${crypto.randomUUID()}.${ext}`,
  });

  if (!decision.ok) return json({ code: decision.code, message: decision.message }, 403);

  const { data, error } = await admin.storage.from(decision.bucket).createSignedUploadUrl(decision.path);
  if (error || !data) return json({ code: 'upload_failed', message: "The photo didn't send. Try again." }, 500);

  return json({ bucket: decision.bucket, path: decision.path, token: data.token, signedUrl: data.signedUrl });
});

-- 0007_storage: private buckets. Nothing is public. Photos are read through short-lived signed links.
-- Files are stored under a folder named after the owner's id, for example ids/<user id>/front.jpg.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('ids', 'ids', false, 5242880, array['image/jpeg', 'image/png']),
  ('booking-photos', 'booking-photos', false, 5242880, array['image/jpeg', 'image/png']),
  ('report-photos', 'report-photos', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- ID photos and selfies: the owner uploads and reads their own; Admins read all.
create policy ids_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy ids_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'ids' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- Job photos: the first folder is the booking id. Only the two people on the booking and Admins can see them.
create policy booking_photos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'booking-photos'
    and public.is_booking_party(((storage.foldername(name))[1])::uuid)
  );
create policy booking_photos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'booking-photos'
    and (public.is_booking_party(((storage.foldername(name))[1])::uuid) or public.is_admin())
  );

-- Report photos: the first folder is the booking id as well.
create policy report_photos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'report-photos'
    and public.is_booking_party(((storage.foldername(name))[1])::uuid)
  );
create policy report_photos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'report-photos'
    and (public.is_booking_party(((storage.foldername(name))[1])::uuid) or public.is_admin())
  );

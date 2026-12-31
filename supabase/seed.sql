-- Seed data for LOCAL development and tests only. It runs on `supabase db reset`.
-- Never run this on the live project. The accounts below are fake numbers that only work
-- locally, where config.jsonc sets a fixed sign-in code for them.

-- Launch areas (placeholder boxes. Replace with real boundaries before launch).
insert into public.launch_areas (id, name, boundary, is_open) values
  ('a0000000-0000-4000-8000-000000000001', 'Poblacion and Agdao',
   extensions.st_makeenvelope(125.590, 7.040, 125.640, 7.090, 4326)::extensions.geography, true),
  ('a0000000-0000-4000-8000-000000000002', 'Buhangin, Lanang and Sasa',
   extensions.st_makeenvelope(125.590, 7.090, 125.670, 7.140, 4326)::extensions.geography, true)
on conflict (id) do nothing;

-- Categories: 4 quote jobs and 3 day-rate petty jobs.
insert into public.categories (name, pricing_style, sort_order) values
  ('Aircon cleaning and repair', 'quote', 1),
  ('Plumbing', 'quote', 2),
  ('Electrical', 'quote', 3),
  ('House cleaning', 'quote', 4),
  ('Queue or errand runner', 'day_rate', 5),
  ('Event helper', 'day_rate', 6),
  ('House day', 'day_rate', 7)
on conflict (name) do nothing;

-- Local test accounts. The profile row is made by the sign-up trigger.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        -- The login system reads these as text, so they must be '' and not null.
                        confirmation_token, recovery_token, email_change_token_new, email_change,
                        email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values
  ('b0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', '639170000001', now(),
   '{"provider":"phone","providers":["phone"]}', '{"role":"client","full_name":"Test Client"}', now(), now(),
   '', '', '', '', '', '', '', ''),
  ('b0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', '639170000002', now(),
   '{"provider":"phone","providers":["phone"]}', '{"role":"specialist","full_name":"Test Specialist"}', now(), now(),
   '', '', '', '', '', '', '', ''),
  ('b0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', '639170000003', now(),
   '{"provider":"phone","providers":["phone"]}', '{"role":"client","full_name":"Test Admin"}', now(), now(),
   '', '', '', '', '', '', '', '')
on conflict (id) do nothing;

-- The only way to be an Admin is to be promoted here or by another Admin.
update public.profiles set role = 'admin', email = 'admin@handhop.test'
where id = 'b0000000-0000-4000-8000-000000000003';

-- The website signs Admins in with email and password. This is the same fake Admin, for this laptop only.
-- Local login: admin@handhop.test / LocalAdmin#2026 (then the 6-digit code from your authenticator app).
update auth.users
   set email = 'admin@handhop.test',
       email_confirmed_at = now(),
       encrypted_password = extensions.crypt('LocalAdmin#2026', extensions.gen_salt('bf')),
       raw_app_meta_data = '{"provider":"email","providers":["email","phone"]}'
 where id = 'b0000000-0000-4000-8000-000000000003';

-- Local ID-scrambling secret. Fake and for this laptop only. Staging and production each get their own random one.
select vault.create_secret('local-dev-secret-not-real', 'id_hash_key')
where not exists (select 1 from vault.secrets where name = 'id_hash_key');

-- Local demo Specialists so the Client search has something to show. Fake names, fake phones, this laptop only.
-- (Staging and production never run this file.)
do $$
declare
  rec record;
  uid uuid;
  cat_id uuid;
begin
  for rec in select * from (values
    (20, 'Mario Dela Cruz',  'Plumber for 12 years. Leaks, clogged drains and new taps.', 7.0770, 125.6140, 'available', 4.8, 31, 'Plumbing',                    35000),
    (21, 'Liza Fernandez',   'Aircon cleaning and repair for homes and small shops.',     7.0905, 125.6100, 'available', 4.6, 18, 'Aircon cleaning and repair',  80000),
    (22, 'Jun Reyes',        'Licensed helper for wiring, lights and breakers.',         7.0600, 125.6000, 'busy',      4.2,  9, 'Electrical',                  45000),
    (23, 'Ana Villanueva',   'House cleaning, move-in and move-out.',                    7.1100, 125.6300, 'available', 5.0,  6, 'House cleaning',              60000),
    (24, 'Carlo Mendoza',    'Plumbing and pipe repair, same-day when possible.',        7.1200, 125.6500, 'offline',   3.9, 22, 'Plumbing',                    30000),
    (25, 'Rhea Santos',      'Cleaning and light errands around Lanang.',                7.0950, 125.6400, 'available', 4.4, 12, 'House cleaning',              55000)
  ) as t(n, name, bio, lat, lng, status, rating, cnt, category, price)
  loop
    uid := ('d0000000-0000-4000-8000-0000000000' || rec.n)::uuid;
    insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values (uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '6391720000' || rec.n, now(),
      '{"provider":"phone","providers":["phone"]}', '{"role":"specialist"}', now(), now(), '', '', '', '', '', '', '', '')
    on conflict (id) do nothing;
    update public.profiles set full_name = rec.name where id = uid;
    insert into public.specialists (profile_id, approval_state, approved_at, availability, bio, service_area_label,
                                    location, rating_avg, rating_count)
    values (uid, 'approved', now(), rec.status::public.availability, rec.bio, 'Davao City',
            extensions.st_setsrid(extensions.st_makepoint(rec.lng, rec.lat), 4326)::extensions.geography, rec.rating, rec.cnt)
    on conflict (profile_id) do nothing;
    select id into cat_id from public.categories where name = rec.category;
    insert into public.specialist_categories (specialist_id, category_id, starts_at_centavos)
    values (uid, cat_id, rec.price) on conflict do nothing;
  end loop;
end $$;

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

-- T011: row-level security is ON for every table, and people only see their own rows.
-- Run with: npx supabase test db   (needs the local database from `supabase start`)
-- Uses the fake accounts from supabase/seed.sql:
--   ...0001 Client, ...0002 Specialist, ...0003 Admin

begin;
select plan(11);

-- Helper: act as one signed-in user.
create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- 1. Every table in public has RLS on.
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'row-level security is on for every table in public'
);

-- A second Client, to test that Clients can''t see each other.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('b0000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', '639170000040', now(),
        '{"provider":"phone"}', '{"role":"client","full_name":"Other Client"}', now(), now());

-- 2. The sign-up trigger made profiles with the chosen role.
select is(
  (select role::text from public.profiles where id = 'b0000000-0000-4000-8000-000000000002'),
  'specialist',
  'a sign-up that picks Specialist gets the Specialist role'
);
select is(
  (select role::text from public.profiles where id = 'b0000000-0000-4000-8000-000000000004'),
  'client',
  'a sign-up that picks Client gets the Client role'
);

-- 3. A sign-up can''t pick Admin.
insert into auth.users (id, instance_id, aud, role, phone, raw_user_meta_data, created_at, updated_at)
values ('b0000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', '639170000005', '{"role":"admin"}', now(), now());
select is(
  (select role::text from public.profiles where id = 'b0000000-0000-4000-8000-000000000005'),
  'client',
  'asking for the Admin role at sign-up gives a Client'
);

-- 4. A Client sees only their own profile.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.profiles), 1, 'a Client sees only their own profile');

-- 5. A Client can''t change their own role.
select throws_ok(
  $$ update public.profiles set role = 'admin' where id = 'b0000000-0000-4000-8000-000000000001' $$,
  'P0001', null, 'a Client can''t make themselves an Admin'
);

-- 6. Addresses are private.
insert into public.client_addresses (client_id, label, line_text, location)
values ('b0000000-0000-4000-8000-000000000001', 'Home', '1 Test St',
        extensions.st_setsrid(extensions.st_makepoint(125.61, 7.06), 4326)::extensions.geography);
select is((select count(*)::int from public.client_addresses), 1, 'a Client sees their own address');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000004');
select is((select count(*)::int from public.client_addresses), 0, 'another Client sees none of it');

-- 7. A pin outside every launch area is refused with the plain message.
select throws_ok(
  $$ insert into public.client_addresses (client_id, label, line_text, location)
     values ('b0000000-0000-4000-8000-000000000004', 'Far', 'Manila',
             extensions.st_setsrid(extensions.st_makepoint(121.0, 14.6), 4326)::extensions.geography) $$,
  'P0001', 'outside_area: Handhop isn''t in this area yet.', 'a pin outside the launch areas is refused'
);

-- 8. The wallet and the ID data are closed to Clients.
select is((select count(*)::int from public.wallet_entries), 0, 'a Client sees no wallet entries');
select is((select count(*)::int from public.specialists), 0, 'a Client can''t read the Specialist table (ID data)');

select * from finish();
rollback;
